export const ACCOUNT_ICON_KEYS = [
  "wallet",
  "cash",
  "bank",
  "card",
  "briefcase",
  "basket",
  "bus",
  "home",
  "receipt",
  "tag",
] as const;

export type AccountIconKey = (typeof ACCOUNT_ICON_KEYS)[number];

export type AccountType = "asset" | "liability" | "income" | "expense";

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  asset: "Asset",
  liability: "Liability",
  income: "Income",
  expense: "Expense",
};

const ACCOUNT_TYPE_BY_NAME: Record<string, AccountType> = {
  cash: "asset",
  salary: "income",
  groceries: "expense",
  transport: "expense",
};

export const accountTypeFor = (name: string): AccountType =>
  ACCOUNT_TYPE_BY_NAME[name.trim().toLowerCase()] ?? "asset";

const ICON_BY_ACCOUNT_NAME: Record<string, AccountIconKey> = {
  cash: "cash",
  salary: "briefcase",
  groceries: "basket",
  transport: "bus",
};

const ICON_BY_ACCOUNT_TYPE: Record<AccountType, AccountIconKey> = {
  asset: "wallet",
  liability: "card",
  income: "briefcase",
  expense: "receipt",
};

export const accountIconKeyFor = (
  name: string | undefined,
  type?: AccountType,
): AccountIconKey => {
  if (!name) return ICON_BY_ACCOUNT_TYPE[type ?? "asset"];
  const override = ICON_BY_ACCOUNT_NAME[name.trim().toLowerCase()];
  if (override) return override;
  return ICON_BY_ACCOUNT_TYPE[type ?? accountTypeFor(name)];
};
