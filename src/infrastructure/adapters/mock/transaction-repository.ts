import type {
  CreatedTransactionSummary,
  CreateTransactionInput,
  ReversedTransactionPage,
  ReversedTransactionQuery,
  ReversedTransactionSummary,
  ReverseTransactionInput,
  TransactionDisplayKind,
  TransactionPage,
  TransactionQuery,
  TransactionRepository,
} from "@/application/ports/transaction-repository";
import {
  TransactionAlreadyReversedError,
  TransactionConflictError,
  TransactionValidationError,
} from "@/application/ports/transaction-repository";
import { TransactionNotFoundError } from "@/application/ports/transaction-repository";
import {
  deriveTransactionDisplay,
  Transaction,
  type AccountDisplayMetadata,
  type ReversedTransactionRow,
  type TransactionDisplaySummary,
} from "@/domain/entities";
import { TransactionType } from "@/domain/value-objects";
import { mockReversedTransactions, mockTransactions } from "./seed";

const toMinor = (value: string): bigint => {
  const [whole, fraction = ""] = value.replace("-", "").split(".");
  return BigInt(whole + fraction.padEnd(2, "0").slice(0, 2));
};

const fromMinor = (value: bigint): string => {
  const negative = value < 0n;
  const digits = (negative ? -value : value).toString().padStart(3, "0");
  return `${negative ? "-" : ""}${digits.slice(0, -2)}.${digits.slice(-2)}`;
};

const negateAmount = (value: string): string => {
  const trimmed = value.trim();
  if (trimmed.startsWith("-")) return trimmed.slice(1);
  if (trimmed.startsWith("+")) return `-${trimmed.slice(1)}`;
  return `-${trimmed}`;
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
  private resolveDisplayAccount?: (
    accountId: string,
  ) => Promise<AccountDisplayMetadata | undefined>;

  public constructor(
    resolveAccountType: (
      accountId: string,
    ) => Promise<string | undefined> = async () => "asset",
    transactions: Transaction[] = [
      ...mockTransactions(),
      ...mockReversedTransactions(),
    ],
    resolveDisplayAccount?: (
      accountId: string,
    ) => Promise<AccountDisplayMetadata | undefined>,
  ) {
    this.transactions = [...transactions];
    this.idempotency = new Map();
    this.nextId = 1;
    this.resolveAccountType = resolveAccountType;
    this.resolveDisplayAccount = resolveDisplayAccount;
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
    const occurredAtDate = new Date(input.occurredAt);
    if (Number.isNaN(occurredAtDate.getTime())) {
      throw new TransactionValidationError(
        "Choose a date and time before saving.",
        "occurredAt",
      );
    }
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
        occurredAt: occurredAtDate,
        createdAt: now,
        updatedAt: now,
        display: {
          displayAmount: summary.displayAmount,
          displayAccountId: summary.displayAccountId,
          displayKind: summary.displayKind,
          displayAccountCount: summary.displayAccountCount,
        },
        postings: input.postings.map((posting) => ({
          accountId: posting.accountId,
          amount: posting.amount,
        })),
      }),
    );
    this.idempotency.set(input.idempotencyKey, { hash, id });
    return summary;
  }

  public snapshot(): Transaction[] {
    return [...this.transactions];
  }

  public async findOne(id: string, _occurredAt?: string): Promise<Transaction> {
    const transaction = this.transactions.find((item) => item.id === id);
    if (!transaction) throw new TransactionNotFoundError(id);
    return transaction;
  }

  public async find(query?: TransactionQuery): Promise<TransactionPage> {
    let items = this.transactions.filter(
      (item) =>
        !item.reversedAt &&
        !item.reversedByTransactionId &&
        !item.reversesTransactionId,
    );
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

  public async findReversed(
    query?: ReversedTransactionQuery,
  ): Promise<ReversedTransactionPage> {
    const limit = query?.limit ?? 40;
    if (!Number.isInteger(limit) || limit < 1 || limit > 40) {
      throw new TransactionValidationError(
        "limit must be between 1 and 40",
        "limit",
      );
    }
    let offset = 0;
    if (query?.cursor) {
      if (!/^\d+$/.test(query.cursor)) {
        throw new TransactionValidationError("invalid cursor", "cursor");
      }
      offset = Number(query.cursor);
    }

    const originals = this.transactions
      .filter(
        (item) =>
          item.reversedAt !== undefined &&
          item.reversedByTransactionId !== undefined,
      )
      .sort(
        (left, right) => right.occurredAt.getTime() - left.occurredAt.getTime(),
      );
    const pairs = originals.flatMap((original) => {
      const reversal = this.transactions.find(
        (item) => item.id === original.reversedByTransactionId,
      );
      return reversal ? [{ original, reversal }] : [];
    });
    const pagePairs = pairs.slice(offset, offset + limit);
    const items: ReversedTransactionRow[] = [];
    for (const { original, reversal } of pagePairs) {
      const originalDisplay = await this.displayFor(original);
      const reversalDisplay = await this.displayFor(reversal);
      const originalAccount = await this.accountMetadataFor(
        originalDisplay.displayAccountId,
        originalDisplay.displayAccount,
      );
      const reversalAccount = await this.accountMetadataFor(
        reversalDisplay.displayAccountId,
        reversalDisplay.displayAccount,
      );
      items.push(
        {
          id: original.id,
          transactionId: original.id,
          description: original.description,
          occurredAt: original.occurredAt,
          displayAmount: originalDisplay.displayAmount,
          displayAccountId: originalDisplay.displayAccountId,
          displayAccount: originalAccount,
          displayKind: originalDisplay.displayKind,
          displayAccountCount: originalDisplay.displayAccountCount,
          rowType: "original",
          reversedByTransactionId: original.reversedByTransactionId,
          reversedByOccurredAt:
            original.reversedByOccurredAt ?? reversal.occurredAt,
        },
        {
          id: reversal.id,
          transactionId: reversal.id,
          description: reversal.description,
          occurredAt: reversal.occurredAt,
          displayAmount: reversalDisplay.displayAmount,
          displayAccountId: reversalDisplay.displayAccountId,
          displayAccount: reversalAccount,
          displayKind: "reversal",
          displayAccountCount: reversalDisplay.displayAccountCount,
          rowType: "reversal",
          reversesTransactionId: original.id,
          reversesOccurredAt: original.occurredAt,
        },
      );
    }
    const nextOffset = offset + pagePairs.length;
    return {
      items,
      nextCursor: nextOffset < pairs.length ? String(nextOffset) : null,
    };
  }

  private async accountMetadataFor(
    accountId: string,
    fallback?: AccountDisplayMetadata,
  ): Promise<AccountDisplayMetadata | undefined> {
    if (this.resolveDisplayAccount) {
      const resolved = await this.resolveDisplayAccount(accountId);
      if (resolved) return resolved;
    }
    return fallback;
  }

  private async displayFor(
    transaction: Transaction,
  ): Promise<TransactionDisplaySummary> {
    if (transaction.display) return transaction.display;
    if (transaction.postings && transaction.postings.length > 0) {
      return deriveTransactionDisplay(transaction.postings);
    }
    const isIncome = transaction.type === TransactionType.Income;
    const magnitude = transaction.amount.replace(/^[+-]/, "");
    return {
      displayAmount: `${isIncome ? "" : "-"}${magnitude}`,
      displayAccountId: transaction.accountId,
      displayKind: isIncome ? "income" : "expense",
      displayAccountCount: 2,
    };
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

  public async reverse(
    input: ReverseTransactionInput,
  ): Promise<ReversedTransactionSummary> {
    const originalOccurredAt = input.originalOccurredAt?.trim();
    if (!originalOccurredAt) {
      throw new TransactionValidationError(
        "occurred_at query parameter is required",
        "originalOccurredAt",
      );
    }
    const lookupTime = new Date(originalOccurredAt).getTime();
    if (Number.isNaN(lookupTime)) {
      throw new TransactionValidationError(
        "occurred_at query parameter is required",
        "originalOccurredAt",
      );
    }
    const occurredAt = new Date(input.occurredAt);
    if (Number.isNaN(occurredAt.getTime())) {
      throw new TransactionValidationError(
        "Use a valid date and time",
        "occurredAt",
      );
    }
    const original = this.transactions.find(
      (item) =>
        item.id === input.id && item.occurredAt.getTime() === lookupTime,
    );
    if (!original) throw new TransactionNotFoundError(input.id);
    if (
      original.reversedAt ||
      original.reversedByTransactionId ||
      original.reversesTransactionId
    ) {
      throw new TransactionAlreadyReversedError();
    }
    if (!original.postings || original.postings.length === 0) {
      throw new TransactionValidationError(
        "Transaction detail is unavailable for reversal",
        "postings",
      );
    }

    const id = `mock-transaction-${this.nextId++}`;
    const now = new Date();
    const displaySource = original.display?.displayAmount ?? original.amount;
    const negatedDisplay = negateAmount(displaySource);
    const incoming = Number(negatedDisplay) > 0;
    const displayAccountId =
      original.display?.displayAccountId ?? original.accountId;
    const postingCount =
      new Set(original.postings.map((posting) => posting.accountId)).size > 2
        ? new Set(original.postings.map((posting) => posting.accountId)).size
        : (original.display?.displayAccountCount ?? 2);
    const reversal = new Transaction({
      id,
      amount: negatedDisplay.replace(/^-/, ""),
      type: incoming ? TransactionType.Income : TransactionType.Expense,
      accountId: displayAccountId,
      categoryId: original.categoryId,
      description: original.description,
      occurredAt,
      createdAt: now,
      updatedAt: now,
      display: {
        displayAmount: negatedDisplay,
        displayAccountId,
        displayKind: incoming ? "income" : "expense",
        displayAccountCount: postingCount,
      },
      postings: original.postings.map((posting) => ({
        accountId: posting.accountId,
        amount: negateAmount(posting.amount),
      })),
      reversesTransactionId: original.id,
      reversesOccurredAt: original.occurredAt,
    });
    const reversedOriginal = new Transaction({
      id: original.id,
      amount: original.amount,
      type: original.type,
      accountId: original.accountId,
      categoryId: original.categoryId,
      description: original.description,
      occurredAt: original.occurredAt,
      createdAt: original.createdAt,
      updatedAt: now,
      display: original.display,
      postings: original.postings,
      reversedAt: now,
      reversedByTransactionId: id,
      reversedByOccurredAt: occurredAt,
      reversesTransactionId: original.reversesTransactionId,
      reversesOccurredAt: original.reversesOccurredAt,
    });

    const originalIndex = this.transactions.indexOf(original);
    this.transactions[originalIndex] = reversedOriginal;
    this.transactions.unshift(reversal);
    return { id };
  }

  private async summarize(
    transaction: Transaction,
  ): Promise<CreatedTransactionSummary> {
    return {
      id: transaction.id,
      description: transaction.description,
      occurredAt: transaction.occurredAt.toISOString(),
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
