import type { TransactionDisplayKind } from "@/domain/value-objects";
import type { AccountDisplayMetadata } from "./account-display-metadata";

export const REVERSED_ROW_TYPES = ["original", "reversal"] as const;

export type ReversedRowType = (typeof REVERSED_ROW_TYPES)[number];

export interface ReversedTransactionRow {
  id: string;
  transactionId: string;
  description: string;
  occurredAt: Date;
  displayAmount: string;
  displayAccountId: string;
  displayAccount?: AccountDisplayMetadata;
  displayKind: TransactionDisplayKind;
  displayAccountCount: number;
  rowType: ReversedRowType;
  reversedByTransactionId?: string;
  reversedByOccurredAt?: Date;
  reversesTransactionId?: string;
  reversesOccurredAt?: Date;
}
