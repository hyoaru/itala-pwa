import type {
  CreatedTransactionSummary,
  CreateTransactionInput,
  TransactionDisplayKind,
  TransactionPage,
  TransactionQuery,
  TransactionRepository,
} from "@/application/ports/transaction-repository";
import {
  TransactionConflictError,
  TransactionValidationError,
} from "@/application/ports/transaction-repository";
import { TransactionNotFoundError } from "@/application/ports/transaction-repository";
import { Transaction } from "@/domain/entities";
import { TransactionType } from "@/domain/value-objects";
import { mockTransactions } from "./seed";

const toMinor = (value: string): bigint => {
  const [whole, fraction = ""] = value.replace("-", "").split(".");
  return BigInt(whole + fraction.padEnd(2, "0").slice(0, 2));
};

const fromMinor = (value: bigint): string => {
  const negative = value < 0n;
  const digits = (negative ? -value : value).toString().padStart(3, "0");
  return `${negative ? "-" : ""}${digits.slice(0, -2)}.${digits.slice(-2)}`;
};

const hashRequest = (key: string, input: CreateTransactionInput): string => {
  const canonical = [
    key,
    input.description.trim(),
    input.occurredAt,
    ...input.postings
      .map((posting) => `${posting.accountId}|${posting.amount}`)
      .sort(),
  ].join("\n");
  let hash = 5381;
  for (let index = 0; index < canonical.length; index++) {
    hash = ((hash << 5) + hash + canonical.charCodeAt(index)) >>> 0;
  }
  return hash.toString(36);
};

export class MockTransactionRepository implements TransactionRepository {
  private transactions: Transaction[];
  private idempotency: Map<string, { hash: string; id: string }>;
  private nextId: number;
  private resolveAccountType: (
    accountId: string,
  ) => Promise<string | undefined>;

  public constructor(
    resolveAccountType: (
      accountId: string,
    ) => Promise<string | undefined> = async () => "asset",
  ) {
    this.transactions = mockTransactions();
    this.idempotency = new Map();
    this.nextId = 1;
    this.resolveAccountType = resolveAccountType;
  }

  public async create(
    input: CreateTransactionInput,
  ): Promise<CreatedTransactionSummary> {
    if (input.postings.length < 2 || input.postings.length > 32) {
      throw new TransactionValidationError(
        "A transaction needs between 2 and 32 legs",
        "postings",
      );
    }

    for (const posting of input.postings) {
      if (!posting.amount || toMinor(posting.amount) === 0n) {
        throw new TransactionValidationError(
          "Each part needs an amount over ₱0.00",
          "postings",
        );
      }
      if ((await this.resolveAccountType(posting.accountId)) === undefined) {
        throw new TransactionNotFoundError(posting.accountId);
      }
    }

    const total = input.postings.reduce(
      (sum, posting) =>
        sum +
        (posting.amount.startsWith("-")
          ? -toMinor(posting.amount)
          : toMinor(posting.amount)),
      0n,
    );
    if (total !== 0n) {
      throw new TransactionValidationError(
        `Legs sum to ${fromMinor(total)} — off by ${fromMinor(total)}`,
        "postings",
      );
    }

    const hash = hashRequest(input.idempotencyKey, input);
    const replay = this.idempotency.get(input.idempotencyKey);
    if (replay) {
      if (replay.hash !== hash) {
        throw new TransactionConflictError(
          "Idempotency key was already used with different values",
        );
      }
      const existing = this.transactions.find((item) => item.id === replay.id)!;
      return this.summarize(existing);
    }

    const id = `mock-transaction-${this.nextId++}`;
    const now = new Date();
    const summary = await this.buildSummary(
      id,
      input.description,
      input.occurredAt,
      input.postings,
    );
    this.transactions.unshift(
      new Transaction({
        id,
        amount: summary.displayAmount,
        type:
          summary.displayKind === "income"
            ? TransactionType.Income
            : TransactionType.Expense,
        accountId: summary.displayAccountId,
        categoryId: "",
        description: input.description,
        occurredAt: new Date(`${input.occurredAt}T00:00:00Z`),
        createdAt: now,
        updatedAt: now,
        display: {
          displayAmount: summary.displayAmount,
          displayAccountId: summary.displayAccountId,
          displayKind: summary.displayKind,
          displayAccountCount: summary.displayAccountCount,
        },
      }),
    );
    this.idempotency.set(input.idempotencyKey, { hash, id });
    return summary;
  }

  public async findOne(id: string): Promise<Transaction> {
    const transaction = this.transactions.find((item) => item.id === id);
    if (!transaction) throw new TransactionNotFoundError(id);
    return transaction;
  }

  public async find(query?: TransactionQuery): Promise<TransactionPage> {
    let items = this.transactions;
    if (query?.type) {
      items = items.filter((item) => item.type === query.type);
    }
    if (query?.accountId) {
      items = items.filter((item) => item.accountId === query.accountId);
    }
    if (query?.categoryId) {
      items = items.filter((item) => item.categoryId === query.categoryId);
    }
    return { items, nextCursor: null };
  }

  public async update(
    id: string,
    amount: string,
    accountId: string,
    categoryId: string,
    description: string,
    occurredAt: Date,
    _idempotencyKey: string,
  ): Promise<void> {
    const transaction = await this.findOne(id);
    const index = this.transactions.indexOf(transaction);
    this.transactions[index] = new Transaction({
      id: transaction.id,
      amount,
      type: transaction.type,
      accountId,
      categoryId,
      description,
      occurredAt,
      createdAt: transaction.createdAt,
      updatedAt: new Date(),
    });
  }

  public async delete(id: string): Promise<void> {
    const transaction = await this.findOne(id);
    this.transactions.splice(this.transactions.indexOf(transaction), 1);
  }

  private async summarize(
    transaction: Transaction,
  ): Promise<CreatedTransactionSummary> {
    return {
      id: transaction.id,
      description: transaction.description,
      occurredAt: transaction.occurredAt.toISOString().slice(0, 10),
      displayAmount: transaction.display?.displayAmount ?? transaction.amount,
      displayAccountId:
        transaction.display?.displayAccountId ?? transaction.accountId,
      displayKind:
        transaction.display?.displayKind ??
        (transaction.type === "income" ? "income" : "expense"),
      displayAccountCount: transaction.display?.displayAccountCount ?? 2,
    };
  }

  private async buildSummary(
    id: string,
    description: string,
    occurredAt: string,
    postings: { accountId: string; amount: string }[],
  ): Promise<CreatedTransactionSummary> {
    const distinct = [...new Set(postings.map((p) => p.accountId))];
    const types = new Map<string, string>();
    for (const accountId of distinct) {
      types.set(
        accountId,
        (await this.resolveAccountType(accountId)) ?? "asset",
      );
    }
    const signed = postings.map((p) => ({
      accountId: p.accountId,
      minor: p.amount.startsWith("-") ? -toMinor(p.amount) : toMinor(p.amount),
    }));
    const isBalanceSheet = (accountId: string) =>
      types.get(accountId) === "asset" || types.get(accountId) === "liability";
    const bs = signed.filter((p) => isBalanceSheet(p.accountId));
    const bsTotal = bs.reduce((sum, p) => sum + p.minor, 0n);

    let displayMinor: bigint;
    let kind: TransactionDisplayKind;
    let displayAccountId: string;
    if (distinct.length > 2) {
      kind = "split";
      const biggest = [...(bs.length ? bs : signed)].sort((a, b) =>
        a.minor < b.minor ? -1 : 1,
      );
      const top = biggest.reduce((best, p) => {
        const absBest = best.minor < 0n ? -best.minor : best.minor;
        const absP = p.minor < 0n ? -p.minor : p.minor;
        if (absP !== absBest) return absP > absBest ? p : best;
        return p.minor < 0n ? p : best;
      });
      displayMinor = top.minor;
      displayAccountId = top.accountId;
    } else if (bsTotal !== 0n) {
      kind = bsTotal < 0n ? "expense" : "income";
      displayMinor = bsTotal;
      displayAccountId = this.largestAccount(bs);
    } else if (bs.length > 0) {
      kind = "transfer";
      const top = this.largest(bs);
      displayMinor = top.minor < 0n ? -top.minor : top.minor;
      displayAccountId = top.accountId;
    } else {
      const top = this.largest(signed);
      kind = top.minor < 0n ? "expense" : "income";
      displayMinor = top.minor;
      displayAccountId = top.accountId;
    }

    return {
      id,
      description,
      occurredAt,
      displayAmount: fromMinor(displayMinor),
      displayAccountId,
      displayKind: kind,
      displayAccountCount: distinct.length,
    };
  }

  private largest(legs: { accountId: string; minor: bigint }[]): {
    accountId: string;
    minor: bigint;
  } {
    return legs.reduce((best, p) => {
      const absBest = best.minor < 0n ? -best.minor : best.minor;
      const absP = p.minor < 0n ? -p.minor : p.minor;
      if (absP !== absBest) return absP > absBest ? p : best;
      return p.minor < 0n ? p : best;
    });
  }

  private largestAccount(legs: { accountId: string; minor: bigint }[]): string {
    return this.largest(legs).accountId;
  }
}
