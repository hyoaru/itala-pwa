import { Transaction } from "@/domain/entities";
import type { FindItem } from "./dto";
import { TransactionType } from "@/domain/value-objects";

export const transactionTypeFromServer: Record<string, TransactionType> = {
  INCOME: TransactionType.Income,
  EXPENSE: TransactionType.Expense,
};

export const transactionTypeToServer: Record<TransactionType, string> = {
  [TransactionType.Income]: "INCOME",
  [TransactionType.Expense]: "EXPENSE",
};

export function toTransaction(data: FindItem): Transaction {
  return new Transaction({
    id: data.id,
    amount: data.amount,
    type: transactionTypeFromServer[data.type],
    accountId: data.account_id,
    categoryId: data.category_id,
    description: data.description,
    occurredAt: new Date(data.occurred_at),
    createdAt: new Date(data.created_at),
    updatedAt: new Date(data.updated_at),
    postings: data.postings?.map((posting) => ({
      accountId: posting.account_id,
      amount: String(posting.amount),
    })),
    reversedAt: data.reversed_at ? new Date(data.reversed_at) : undefined,
    reversedByTransactionId: data.reversed_by_transaction_id ?? undefined,
    reversedByOccurredAt: data.reversed_by_occurred_at
      ? new Date(data.reversed_by_occurred_at)
      : undefined,
    reversesTransactionId: data.reverses_transaction_id ?? undefined,
    reversesOccurredAt: data.reverses_occurred_at
      ? new Date(data.reverses_occurred_at)
      : undefined,
  });
}
