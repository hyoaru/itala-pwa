export const ACCOUNT_TYPES = [
  "asset",
  "liability",
  "income",
  "expense",
] as const;

export type AccountType = (typeof ACCOUNT_TYPES)[number];

export const isAccountType = (value: unknown): value is AccountType =>
  typeof value === "string" &&
  (ACCOUNT_TYPES as readonly string[]).includes(value);
