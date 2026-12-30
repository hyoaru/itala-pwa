import type { Transaction, TransactionDisplaySummary } from "@/domain/entities";
import { TransactionType } from "@/domain/value-objects";

// L2 summary display fields are preferred when an adapter provides them.
// Legacy /transactions rows keep working until the summary read lands.
export const activityDisplayFor = (
  transaction: Transaction,
): TransactionDisplaySummary => {
  if (transaction.display) return transaction.display;
  const isIncome = transaction.type === TransactionType.Income;
  const amount = transaction.amount.startsWith("-")
    ? transaction.amount
    : `${isIncome ? "" : "-"}${transaction.amount}`;
  return {
    displayAmount: amount,
    displayAccountId: transaction.accountId,
    displayKind: isIncome ? "income" : "expense",
    displayAccountCount: 2,
  };
};
