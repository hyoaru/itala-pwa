import {
  type CreatedTransactionSummary,
  type CreateTransactionInput,
  type ReversedTransactionSummary,
  type ReverseTransactionInput,
  type ReversedTransactionPage,
  type ReversedTransactionQuery,
  type TransactionPage,
  type TransactionQuery,
  type TransactionRepository,
  TransactionRepositoryError,
} from "@/application/ports/transaction-repository";
import type { Transaction } from "@/domain/entities";
import { logger } from "@/infrastructure/logger";

export class LoggingTransactionRepository implements TransactionRepository {
  private inner: TransactionRepository;

  public constructor(inner: TransactionRepository) {
    this.inner = inner;
  }

  private logFailure(
    message: string,
    extra: object | undefined,
    error: unknown,
  ): void {
    const isExpected =
      error instanceof TransactionRepositoryError &&
      error.constructor !== TransactionRepositoryError;
    const errorMessage = error instanceof Error ? error.message : String(error);
    const fullMessage = `${message}: ${errorMessage}`;
    if (isExpected) {
      logger.warn(fullMessage, extra);
    } else {
      logger.error(fullMessage, extra);
    }
  }

  public async create(
    input: CreateTransactionInput,
  ): Promise<CreatedTransactionSummary> {
    try {
      logger.debug("Creating transaction", {
        postings: input.postings.length,
      });
      const result = await this.inner.create(input);
      logger.info("Transaction created", { id: result.id });
      return result;
    } catch (error) {
      this.logFailure(
        "Failed to create transaction",
        { postings: input.postings.length },
        error,
      );
      throw error;
    }
  }

  public async findOne(id: string, occurredAt?: string): Promise<Transaction> {
    try {
      logger.debug("Finding transaction", { id, occurredAt });
      const result = await this.inner.findOne(id, occurredAt);
      logger.info("Transaction found", { id });
      return result;
    } catch (error) {
      this.logFailure("Failed to find transaction", { id }, error);
      throw error;
    }
  }

  public async find(query?: TransactionQuery): Promise<TransactionPage> {
    try {
      logger.debug("Finding transactions", { query });
      const result = await this.inner.find(query);
      logger.info("Transactions found", { query });
      return result;
    } catch (error) {
      this.logFailure("Failed to find transactions", { query }, error);
      throw error;
    }
  }

  public async findReversed(
    query?: ReversedTransactionQuery,
  ): Promise<ReversedTransactionPage> {
    try {
      logger.debug("Finding reversed transactions", { query });
      const result = await this.inner.findReversed(query);
      logger.info("Reversed transactions found", { query });
      return result;
    } catch (error) {
      this.logFailure("Failed to find reversed transactions", { query }, error);
      throw error;
    }
  }

  public async update(
    id: string,
    amount: string,
    accountId: string,
    categoryId: string,
    description: string,
    occurredAt: Date,
    idempotencyKey: string,
  ): Promise<void> {
    try {
      logger.debug("Updating transaction", { id, accountId, categoryId });
      await this.inner.update(
        id,
        amount,
        accountId,
        categoryId,
        description,
        occurredAt,
        idempotencyKey,
      );
      logger.info("Transaction updated", { id, accountId, categoryId });
    } catch (error) {
      this.logFailure(
        "Failed to update transaction",
        { id, accountId, categoryId },
        error,
      );
      throw error;
    }
  }

  public async delete(id: string): Promise<void> {
    try {
      logger.debug("Deleting transaction", { id });
      await this.inner.delete(id);
      logger.info("Transaction deleted", { id });
    } catch (error) {
      this.logFailure("Failed to delete transaction", { id }, error);
      throw error;
    }
  }

  public async reverse(
    input: ReverseTransactionInput,
  ): Promise<ReversedTransactionSummary> {
    try {
      logger.debug("Reversing transaction", { id: input.id });
      const result = await this.inner.reverse(input);
      logger.info("Transaction reversed", {
        id: input.id,
        reversalId: result.id,
      });
      return result;
    } catch (error) {
      this.logFailure("Failed to reverse transaction", { id: input.id }, error);
      throw error;
    }
  }
}
