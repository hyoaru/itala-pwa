export const TRANSACTION_DISPLAY_KINDS = [
  "expense",
  "income",
  "transfer",
  "split",
  "reversal",
] as const;

export type TransactionDisplayKind = (typeof TRANSACTION_DISPLAY_KINDS)[number];
