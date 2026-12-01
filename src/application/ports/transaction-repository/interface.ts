import type { Transaction } from "@/domain/entities";
import type { TransactionType } from "@/domain/value-objects";

export interface TransactionQuery {
  type?: TransactionType;
  accountId?: string;
  categoryId?: string;
  from?: string;
  to?: string;
  cursor?: string;
}

export interface TransactionPage {
  items: Transaction[];
  nextCursor: string | null;
}

export interface TransactionPostingInput {
  accountId: string;
  amount: string;
}

export interface CreateTransactionInput {
  description: string;
  occurredAt: string;
  postings: TransactionPostingInput[];
  idempotencyKey: string;
}

export type TransactionDisplayKind =
  "expense" | "income" | "transfer" | "split";

export interface CreatedTransactionSummary {
  id: string;
  description: string;
  occurredAt: string;
  displayAmount: string;
  displayAccountId: string;
  displayKind: TransactionDisplayKind;
  displayAccountCount: number;
}

export interface TransactionRepository {
  create(input: CreateTransactionInput): Promise<CreatedTransactionSummary>;
  findOne(id: string): Promise<Transaction>;
  find(query?: TransactionQuery): Promise<TransactionPage>;
  update(
    id: string,
    amount: string,
    accountId: string,
    categoryId: string,
    description: string,
    occurredAt: Date,
    idempotencyKey: string,
  ): Promise<void>;
  delete(id: string): Promise<void>;
}
