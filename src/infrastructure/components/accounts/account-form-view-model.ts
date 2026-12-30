import {
  AccountAlreadyExistsError,
  AccountNotFoundError,
  AccountRepositoryError,
  AccountValidationError,
} from "@/application/ports/account-repository";
import type {
  CreateAccountRequest,
  UpdateAccountRequest,
} from "@/application/use-cases";
import type { AccountType } from "@/domain/value-objects";
import {
  ACCOUNT_TYPE_LABELS,
  resolveAccountIconKey,
  type AccountIconKey,
} from "../ui/account-icon-key";

export interface AccountTypeOption {
  type: AccountType;
  label: string;
  hint: string;
}

export const ACCOUNT_TYPE_OPTIONS: readonly AccountTypeOption[] = [
  {
    type: "asset",
    label: ACCOUNT_TYPE_LABELS.asset,
    hint: "Cash, bank, wallet",
  },
  {
    type: "liability",
    label: ACCOUNT_TYPE_LABELS.liability,
    hint: "A card or loan you owe",
  },
  {
    type: "income",
    label: ACCOUNT_TYPE_LABELS.income,
    hint: "Salary, allowance",
  },
  {
    type: "expense",
    label: ACCOUNT_TYPE_LABELS.expense,
    hint: "Groceries, transport",
  },
] as const;

export const ACCOUNT_ICON_LABELS: Record<AccountIconKey, string> = {
  wallet: "Wallet",
  cash: "Cash",
  bank: "Bank",
  card: "Card",
  briefcase: "Briefcase",
  basket: "Basket",
  bus: "Bus",
  home: "Home",
  receipt: "Receipt",
  tag: "Tag",
};

export const DEFAULT_ACCOUNT_TYPE: AccountType = "asset";

export const defaultAccountIconForType = (type: AccountType): AccountIconKey =>
  resolveAccountIconKey(type);

export const toggleAccountIconSelection = (
  current: AccountIconKey | null,
  key: AccountIconKey,
): AccountIconKey | null => (current === key ? null : key);

export const validateAccountName = (name: string): string | undefined =>
  name.trim().length === 0 ? "Add a name for this account." : undefined;

export const buildCreateAccountRequest = (input: {
  name: string;
  type: AccountType;
  icon?: AccountIconKey | null;
}): CreateAccountRequest => ({
  name: input.name.trim(),
  type: input.type,
  ...(input.icon ? { icon: input.icon } : {}),
});

export const buildUpdateAccountRequest = (input: {
  id: string;
  name: string;
  icon?: AccountIconKey | null;
}): UpdateAccountRequest => ({
  id: input.id,
  name: input.name.trim(),
  icon: input.icon ?? null,
});

export const describeAccountSaveError = (error: unknown): string => {
  if (error instanceof AccountAlreadyExistsError) {
    return "An account with this name already exists.";
  }
  if (error instanceof AccountNotFoundError) {
    return "We couldn't find that account. It may have been removed.";
  }
  if (error instanceof AccountValidationError) {
    return "Check the account details and try again.";
  }
  if (error instanceof AccountRepositoryError) {
    return "Couldn't save this account. Try again.";
  }
  return "Couldn't save this account. Try again.";
};

export const describeAccountDeleteError = (error: unknown): string => {
  if (error instanceof AccountNotFoundError) {
    return "We couldn't find that account. It may have already been removed.";
  }
  if (error instanceof AccountRepositoryError) {
    return "Couldn't delete this account. Try again.";
  }
  return "Couldn't delete this account. Try again.";
};
