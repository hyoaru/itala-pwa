import type { ReversedTransactionRow, Transaction } from "@/domain/entities";
import type {
  TransactionDisplayKind,
  TransactionType,
} from "@/domain/value-objects";

export type { TransactionDisplayKind };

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

export interface ReversedTransactionQuery {
  limit?: number;
  cursor?: string;
}

export interface ReversedTransactionPage {
  items: ReversedTransactionRow[];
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

export interface CreatedTransactionSummary {
  id: string;
  description: string;
  occurredAt: string;
  displayAmount: string;
  displayAccountId: string;
  displayKind: TransactionDisplayKind;
  displayAccountCount: number;
}

export interface ReverseTransactionInput {
  id: string;
  originalOccurredAt: string;
  occurredAt: string;
}

export interface ReversedTransactionSummary {
  id: string;
}

export interface TransactionRepository {
  create(input: CreateTransactionInput): Promise<CreatedTransactionSummary>;
  findOne(id: string, occurredAt?: string): Promise<Transaction>;
  find(query?: TransactionQuery): Promise<TransactionPage>;
  findReversed(
    query?: ReversedTransactionQuery,
  ): Promise<ReversedTransactionPage>;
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
  reverse(input: ReverseTransactionInput): Promise<ReversedTransactionSummary>;
}
