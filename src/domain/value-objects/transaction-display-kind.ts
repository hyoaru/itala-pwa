export const TRANSACTION_DISPLAY_KINDS = [
  "expense",
  "income",
  "transfer",
  "split",
] as const;

export type TransactionDisplayKind = (typeof TRANSACTION_DISPLAY_KINDS)[number];
