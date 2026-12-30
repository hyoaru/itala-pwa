import type { Account, Transaction } from "@/domain/entities";
import { TransactionType } from "@/domain/value-objects";
import { accountIconKeyFor, type AccountIconKey } from "../ui/account-icon-key";

export type AccountType = "asset" | "liability" | "income" | "expense";

const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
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

export interface HomeHeroView {
  accountName: string;
  typeLabel: string;
  balanceLabel: string;
  contextLabel: string;
}

export interface HomeActivityRow {
  id: string;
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
}

const PESOS = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const PESOS_WHOLE = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
});

const SHORT_DATE = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

const MONTH_LABEL = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const plural = (count: number, singular: string, pluralForm: string) =>
  `${count} ${count === 1 ? singular : pluralForm}`;

const formatAmount = (transaction: Transaction): string => {
  const magnitude = Math.abs(Number(transaction.amount));
  const incoming = transaction.type === TransactionType.Income;
  return `${incoming ? "+" : "−"}₱${PESOS.format(magnitude)}`;
};

export const buildHomeView = (
  accounts: readonly Account[],
  transactions: readonly Transaction[],
): HomeView => {
  const newestFirst = [...transactions].sort(
    (left, right) => right.occurredAt.getTime() - left.occurredAt.getTime(),
  );
  const accountById = new Map(accounts.map((account) => [account.id, account]));
  const heroAccount =
    accounts.find((account) => accountTypeFor(account.name) === "asset") ??
    accounts[0];
  const types = new Set(
    accounts.map((account) => accountTypeFor(account.name)),
  );
  const contextLabel = `${plural(accounts.length, "account", "accounts")} · ${plural(types.size, "type", "types")}`;

  const recentActivity = newestFirst.slice(0, 3).map((transaction) => {
    const account = accountById.get(transaction.accountId);
    const accountName = account?.name ?? "Deleted";
    const incoming = transaction.type === TransactionType.Income;
    return {
      id: transaction.id,
      title: transaction.description,
      metaLabel: `${SHORT_DATE.format(transaction.occurredAt)} · ${accountName}`,
      accountName,
      icon: accountIconKeyFor(accountName),
      amountLabel: formatAmount(transaction),
      incoming,
    };
  });

  const monthDate =
    newestFirst[0]?.occurredAt ?? accounts[0]?.updatedAt ?? new Date();

  return {
    monthLabel: MONTH_LABEL.format(monthDate),
    hero: heroAccount
      ? {
          accountName: heroAccount.name,
          typeLabel: ACCOUNT_TYPE_LABELS[accountTypeFor(heroAccount.name)],
          balanceLabel: `₱${PESOS_WHOLE.format(Number(heroAccount.balance))}`,
          contextLabel,
        }
      : null,
    recentActivity,
  };
};
