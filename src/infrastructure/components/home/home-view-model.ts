import type { Account, AccountBalance, Transaction } from "@/domain/entities";
import { TransactionType } from "@/domain/value-objects";
import { formatPesosBalance } from "../../formatting/currency";
import {
  formatMonthLabel,
  formatShortDate,
} from "../../formatting/display-date";
import { resolveAccountType, resolveDisplayAccount } from "../account-display";
import {
  ACCOUNT_TYPE_LABELS,
  accountTypeFor,
  type AccountIconKey,
} from "../ui/account-icon-key";

export { accountTypeFor };
export type { AccountType } from "../ui/account-icon-key";

export type HomeAccountBalance = Account | AccountBalance;

export interface HomeHeroView {
  accountName: string;
  typeLabel: string;
  balanceLabel: string;
  contextLabel: string;
}

export interface HomeActivityRow {
  id: string;
  occurredAt: Date;
  title: string;
  metaLabel: string;
  accountName: string;
  icon: AccountIconKey;
  amountLabel: string;
  incoming: boolean;
}

export interface HomeView {
  monthLabel: string;
  hero: HomeHeroView | null;
  recentActivity: HomeActivityRow[];
  firstRun: boolean;
}

const PESOS = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const formatHomeMonthLabel = (date: Date): string =>
  formatMonthLabel(date);

const plural = (count: number, singular: string, pluralForm: string) =>
  `${count} ${count === 1 ? singular : pluralForm}`;

const formatAmount = (transaction: Transaction): string => {
  const magnitude = Math.abs(Number(transaction.amount));
  const incoming = transaction.type === TransactionType.Income;
  return `${incoming ? "+" : "−"}₱${PESOS.format(magnitude)}`;
};

export const buildHomeView = (
  accounts: readonly HomeAccountBalance[],
  transactions: readonly Transaction[],
  now: Date = new Date(),
): HomeView => {
  const newestFirst = [...transactions].sort(
    (left, right) => right.occurredAt.getTime() - left.occurredAt.getTime(),
  );
  const accountById = new Map(accounts.map((account) => [account.id, account]));
  const heroAccount =
    accounts.find((account) => resolveAccountType(account) === "asset") ??
    accounts[0];
  const types = new Set(accounts.map((account) => resolveAccountType(account)));
  const contextLabel = `${plural(accounts.length, "account", "accounts")} · ${plural(types.size, "type", "types")}`;

  const recentActivity = newestFirst.slice(0, 3).map((transaction) => {
    const displayAccountId =
      transaction.display?.displayAccountId ?? transaction.accountId;
    const resolved = resolveDisplayAccount(
      accountById.get(displayAccountId),
      transaction.display?.displayAccount,
    );
    const incoming = transaction.type === TransactionType.Income;
    return {
      id: transaction.id,
      occurredAt: transaction.occurredAt,
      title: transaction.description,
      metaLabel: `${formatShortDate(transaction.occurredAt)} · ${resolved.name}`,
      accountName: resolved.name,
      icon: resolved.icon,
      amountLabel: formatAmount(transaction),
      incoming,
    };
  });

  const monthDate =
    newestFirst[0]?.occurredAt ??
    (accounts[0] && "updatedAt" in accounts[0]
      ? accounts[0].updatedAt
      : undefined) ??
    now;

  return {
    monthLabel: formatHomeMonthLabel(monthDate),
    hero: heroAccount
      ? {
          accountName: heroAccount.name,
          typeLabel: ACCOUNT_TYPE_LABELS[resolveAccountType(heroAccount)],
          balanceLabel: formatPesosBalance(heroAccount.balance),
          contextLabel,
        }
      : null,
    recentActivity,
    firstRun: accounts.length === 0 && transactions.length === 0,
  };
};
