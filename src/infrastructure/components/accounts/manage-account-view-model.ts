import type { Account } from "@/domain/entities";
import type { AccountType } from "@/domain/value-objects";
import { formatPesosBalance } from "../../formatting/currency";
import {
  ACCOUNT_TYPE_LABELS,
  accountTypeFor,
  isAccountIconKey,
  type AccountIconKey,
} from "../ui/account-icon-key";

export interface ManageAccountViewModel {
  eyebrow: string;
  balanceLabel: string;
  typeLabel: string;
}

export const resolveManageAccountType = (account: Account): AccountType =>
  account.type ?? accountTypeFor(account.name);

export const formatAccountBalance = (balance: string): string =>
  formatPesosBalance(balance);

export const buildManageAccountView = (
  account: Account,
  balance: string = account.balance,
): ManageAccountViewModel => {
  const type = resolveManageAccountType(account);
  const typeLabel = ACCOUNT_TYPE_LABELS[type];
  return {
    eyebrow: `${account.name} · ${typeLabel}`,
    balanceLabel: formatAccountBalance(balance),
    typeLabel,
  };
};

export const initialManageIcon = (account: Account): AccountIconKey | null =>
  isAccountIconKey(account.icon) ? account.icon : null;
