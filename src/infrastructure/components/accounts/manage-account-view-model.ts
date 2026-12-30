import type { Account } from "@/domain/entities";
import type { AccountType } from "@/domain/value-objects";
import {
  ACCOUNT_TYPE_LABELS,
  accountTypeFor,
  isAccountIconKey,
  type AccountIconKey,
} from "../ui/account-icon-key";

const PESOS = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export interface ManageAccountViewModel {
  eyebrow: string;
  balanceLabel: string;
  typeLabel: string;
}

export const resolveManageAccountType = (account: Account): AccountType =>
  account.type ?? accountTypeFor(account.name);

export const formatAccountBalance = (balance: string): string => {
  const numeric = Number(balance);
  if (!Number.isFinite(numeric)) return "₱0.00";
  const magnitude = `₱${PESOS.format(Math.abs(numeric))}`;
  return numeric < 0 ? `−${magnitude}` : magnitude;
};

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
