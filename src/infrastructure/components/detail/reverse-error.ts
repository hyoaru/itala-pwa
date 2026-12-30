import { AccountNotFoundError } from "@/application/ports/account-repository";
import {
  TransactionAlreadyReversedError,
  TransactionConflictError,
  TransactionLockedError,
  TransactionNotFoundError,
  TransactionValidationError,
} from "@/application/ports/transaction-repository";

export interface ReverseFailureView {
  message: string;
  terminal: boolean;
  actionLabel?: "Already reversed" | "Can't be reversed";
}

export const describeReverseFailure = (error: unknown): ReverseFailureView => {
  if (error instanceof TransactionAlreadyReversedError) {
    return {
      message: "Already reversed",
      terminal: true,
      actionLabel: "Already reversed",
    };
  }
  if (error instanceof AccountNotFoundError) {
    return {
      message:
        "This entry uses a deleted or missing account, so it can't be reversed.",
      terminal: true,
      actionLabel: "Can't be reversed",
    };
  }
  if (error instanceof TransactionNotFoundError) {
    return {
      message:
        "This transaction is no longer in your history, so it can't be reversed.",
      terminal: true,
      actionLabel: "Can't be reversed",
    };
  }
  if (error instanceof TransactionValidationError) {
    return {
      message:
        "This entry's date or details are incomplete, so it can't be reversed.",
      terminal: true,
      actionLabel: "Can't be reversed",
    };
  }
  if (error instanceof TransactionLockedError) {
    return {
      message: "Another change is still finishing. Try again in a moment.",
      terminal: false,
    };
  }
  if (error instanceof TransactionConflictError) {
    return {
      message: "This transaction changed. Refresh the page and try again.",
      terminal: false,
    };
  }
  return {
    message:
      "Couldn't reverse this transaction. Check your connection and try again.",
    terminal: false,
  };
};
