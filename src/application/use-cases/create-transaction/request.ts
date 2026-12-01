import type { TransactionPostingInput } from "@/application/ports/transaction-repository";

export type CreateTransactionRequest = {
  description: string;
  occurredAt: string;
  postings: TransactionPostingInput[];
  idempotencyKey: string;
};
