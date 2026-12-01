import type {
  TransactionPage,
  TransactionQuery,
  TransactionRepository,
} from "@/application/ports/transaction-repository";
import { TransactionNotFoundError } from "@/application/ports/transaction-repository";
import type { TransactionType } from "@/domain/value-objects";
import { Transaction } from "@/domain/entities";
import { mockTransactions } from "./seed";

export class MockTransactionRepository implements TransactionRepository {
  private transactions: Transaction[];
  private nextId: number;
  private resolveType: (categoryId: string) => Promise<TransactionType>;

  public constructor(
    resolveType: (categoryId: string) => Promise<TransactionType> = async () =>
      "expense" as TransactionType,
  ) {
    this.transactions = mockTransactions();
    this.nextId = 1;
    this.resolveType = resolveType;
  }

  public async create(
    amount: string,
    accountId: string,
    categoryId: string,
    description: string,
    occurredAt: Date,
    _idempotencyKey: string,
  ): Promise<string> {
    const id = `mock-transaction-${this.nextId++}`;
    const now = new Date();
    this.transactions.unshift(
      new Transaction({
        id,
        amount,
        type: await this.resolveType(categoryId),
        accountId,
        categoryId,
        description,
        occurredAt,
        createdAt: now,
        updatedAt: now,
      }),
    );
    return id;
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
}
