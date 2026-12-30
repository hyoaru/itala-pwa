import type {
  AccountDisplayMetadata,
  ReversedTransactionRow,
  TransactionPosting,
} from "@/domain/entities";
import { deriveTransactionDisplay, Transaction } from "@/domain/entities";
import type {
  TransactionDisplayKind,
  TransactionType,
} from "@/domain/value-objects";
import {
  isAccountType,
  TransactionType as TransactionTypeValue,
} from "@/domain/value-objects";
import type {
  DisplayAccountDTO,
  FindItem,
  FindOneResponse,
  ReversedItem,
  TransactionPostingDTO,
} from "./dto";

export const transactionTypeFromServer: Record<string, TransactionType> = {
  INCOME: TransactionTypeValue.Income,
  EXPENSE: TransactionTypeValue.Expense,
};

export const transactionTypeToServer: Record<TransactionType, string> = {
  [TransactionTypeValue.Income]: "INCOME",
  [TransactionTypeValue.Expense]: "EXPENSE",
};

export const toAccountDisplayMetadata = (
  data?: DisplayAccountDTO | null,
): AccountDisplayMetadata | undefined => {
  if (!data || !isAccountType(data.type)) return undefined;
  return {
    id: data.id,
    name: data.name,
    type: data.type,
    icon: data.icon ? data.icon : undefined,
  };
};

const toPosting = (posting: TransactionPostingDTO): TransactionPosting => ({
  accountId: posting.account_id,
  amount: String(posting.amount),
  account: toAccountDisplayMetadata(posting.account),
});

const parseDisplayKind = (
  value: string | undefined,
): TransactionDisplayKind | undefined => {
  if (
    value === "expense" ||
    value === "income" ||
    value === "transfer" ||
    value === "split" ||
    value === "reversal"
  ) {
    return value;
  }
  return undefined;
};

const parseDate = (value?: string | null): Date | undefined => {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
};

export function toTransaction(data: FindItem | FindOneResponse): Transaction {
  const occurredAt = new Date(data.occurred_at);
  const postings = data.postings?.map(toPosting);
  const displayAccount = toAccountDisplayMetadata(
    "display_account" in data ? data.display_account : undefined,
  );
  const displayAmount =
    "display_amount" in data ? data.display_amount : undefined;
  const displayAccountId =
    "display_account_id" in data ? data.display_account_id : undefined;
  const displayKind =
    "display_kind" in data ? parseDisplayKind(data.display_kind) : undefined;
  const displayAccountCount =
    "display_account_count" in data ? data.display_account_count : undefined;
  const serverDisplay =
    displayAmount !== undefined &&
    displayAccountId !== undefined &&
    displayKind !== undefined &&
    displayAccountCount !== undefined
      ? {
          displayAmount,
          displayAccountId,
          displayKind,
          displayAccountCount,
          displayAccount,
        }
      : undefined;
  const derivedDisplay =
    serverDisplay ??
    (postings && postings.length > 0
      ? deriveTransactionDisplay(postings)
      : undefined);
  const type =
    (data.type ? transactionTypeFromServer[data.type] : undefined) ??
    (derivedDisplay?.displayKind === "income"
      ? TransactionTypeValue.Income
      : TransactionTypeValue.Expense);
  const createdAt = parseDate(data.created_at) ?? occurredAt;
  const updatedAt = parseDate(data.updated_at) ?? createdAt;

  return new Transaction({
    id: data.id,
    amount:
      data.amount ?? derivedDisplay?.displayAmount.replace(/^[+-]/, "") ?? "0",
    type,
    accountId: data.account_id ?? derivedDisplay?.displayAccountId ?? "",
    categoryId: data.category_id ?? "",
    description: data.description,
    occurredAt,
    createdAt,
    updatedAt,
    display: derivedDisplay,
    postings,
    reversedAt: parseDate(data.reversed_at),
    reversedByTransactionId: data.reversed_by_transaction_id ?? undefined,
    reversedByOccurredAt: parseDate(data.reversed_by_occurred_at),
    reversesTransactionId: data.reverses_transaction_id ?? undefined,
    reversesOccurredAt: parseDate(data.reverses_occurred_at),
  });
}

export function toReversedTransaction(
  data: ReversedItem,
): ReversedTransactionRow {
  const rowType = data.row_type === "reversal" ? "reversal" : "original";
  return {
    id: data.id,
    transactionId: data.transaction_id,
    description: data.description,
    occurredAt: new Date(data.occurred_at),
    displayAmount: data.display_amount,
    displayAccountId: data.display_account_id,
    displayAccount: toAccountDisplayMetadata(data.display_account),
    displayKind: parseDisplayKind(data.display_kind) ?? "expense",
    displayAccountCount: data.display_account_count,
    rowType,
    reversedByTransactionId: data.reversed_by_transaction_id ?? undefined,
    reversedByOccurredAt: parseDate(data.reversed_by_occurred_at),
    reversesTransactionId: data.reverses_transaction_id ?? undefined,
    reversesOccurredAt: parseDate(data.reverses_occurred_at),
  };
}
