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

const ICON_BY_ACCOUNT_NAME: Record<string, AccountIconKey> = {
  cash: "cash",
  salary: "briefcase",
  groceries: "basket",
  transport: "bus",
};

export const accountIconKeyFor = (name: string | undefined): AccountIconKey => {
  if (!name) return "wallet";
  return ICON_BY_ACCOUNT_NAME[name.trim().toLowerCase()] ?? "wallet";
};
