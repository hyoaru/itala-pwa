import type {
  Account,
  AccountBalance,
  AccountStatementEntry,
  Transaction,
} from "@/domain/entities";
import { formatPesosBalance } from "../../formatting/currency";
import { formatShortDate } from "../../formatting/display-date";
import { resolveAccountType, resolveDisplayAccount } from "../account-display";
import {
  ACCOUNT_TYPE_LABELS,
  type AccountIconKey,
  type AccountType,
} from "../ui/account-icon-key";
import { activityDisplayFor } from "./browse-activity-source";

export type BrowseTab = "activity" | "accounts";

export type AccountsFilter = "all" | "asset" | "income" | "expense";

export type AccountGroupType = Exclude<AccountType, "liability">;

export const ACCOUNT_FILTERS: readonly {
  key: AccountsFilter;
  label: string;
}[] = [
  { key: "all", label: "All" },
  { key: "asset", label: "Assets" },
  { key: "income", label: "Income" },
  { key: "expense", label: "Expenses" },
];

const ACCOUNT_GROUP_DEFS: readonly {
  type: AccountGroupType;
  heading: string;
  listLabel: string;
}[] = [
  { type: "asset", heading: "ASSETS", listLabel: "Asset accounts" },
  { type: "income", heading: "INCOME", listLabel: "Income accounts" },
  { type: "expense", heading: "EXPENSES", listLabel: "Expense accounts" },
];

export interface BrowseAccountRowView {
  id: string;
  name: string;
  type: AccountGroupType;
  typeLabel: string;
  icon: AccountIconKey;
  amountLabel: string;
  incoming: boolean;
  spentLabel: boolean;
  activityCopy: string;
}

export interface BrowseAccountGroupView {
  type: AccountGroupType;
  heading: string;
  listLabel: string;
  rows: BrowseAccountRowView[];
}

export interface BrowseAccountsView {
  groups: BrowseAccountGroupView[];
}

export type BrowseAccountPreviewView =
  { kind: "account"; row: BrowseAccountRowView } | { kind: "deleted" };

export interface AccountsViewState {
  filter: AccountsFilter;
  selectedAccountId: string | null;
}

export const INITIAL_ACCOUNTS_VIEW_STATE: AccountsViewState = {
  filter: "all",
  selectedAccountId: null,
};

export const buildAccountActivityCopy = (
  entries: readonly Transaction[],
  fallbackCopy = "",
): string => {
  const newestFirst = [...entries]
    .filter((entry) => entry.description.trim().length > 0)
    .sort(
      (left, right) => right.occurredAt.getTime() - left.occurredAt.getTime(),
    )
    .slice(0, 3);

  if (newestFirst.length === 0) return fallbackCopy;

  const parts = newestFirst.map((entry) => {
    const display = activityDisplayFor(entry);
    const isSplit =
      display.displayKind === "split" || display.displayAccountCount > 2;
    const description = entry.description.trim();
    return isSplit
      ? `${formatShortDate(entry.occurredAt)} ${description.toLowerCase()}`
      : description;
  });

  if (parts.length === 1) {
    return `${parts[0]} · ${formatShortDate(newestFirst[0].occurredAt)}`;
  }

  return parts.join(" · ");
};

export interface StatementActivityEntryView {
  id: string;
  transactionId: string;
  description: string;
  occurredAt: Date;
  amount: string;
  incoming: boolean;
  accountName: string;
  icon: AccountIconKey;
}

export const toStatementActivityEntryView = (
  entry: AccountStatementEntry,
  accounts: readonly Account[] = [],
): StatementActivityEntryView => {
  const account = accounts.find((item) => item.id === entry.accountId);
  const resolved = resolveDisplayAccount(account, entry.account);
  return {
    id: entry.id,
    transactionId: entry.transactionId,
    description: entry.description,
    occurredAt: entry.occurredAt,
    amount: entry.amount,
    incoming: Number(entry.amount) > 0,
    accountName: resolved.name,
    icon: resolved.icon,
  };
};

export const buildStatementActivityCopy = (
  entries: readonly AccountStatementEntry[],
  fallbackCopy = "",
  accounts: readonly Account[] = [],
): string => {
  const newestFirst = entries
    .map((entry) => toStatementActivityEntryView(entry, accounts))
    .filter((entry) => entry.description.trim().length > 0)
    .sort(
      (left, right) => right.occurredAt.getTime() - left.occurredAt.getTime(),
    )
    .slice(0, 3);

  if (newestFirst.length === 0) return fallbackCopy;

  const parts = newestFirst.map((entry) => entry.description.trim());
  if (parts.length === 1) {
    return `${parts[0]} · ${formatShortDate(newestFirst[0].occurredAt)}`;
  }
  return parts.join(" · ");
};

const formatBalanceAmount = (balance: string): string | undefined => {
  const numeric = Number(balance);
  if (!Number.isFinite(numeric)) return undefined;
  return formatPesosBalance(numeric);
};

export const buildBrowseAccountsView = (
  accounts: readonly Account[],
  activityCopyByAccountId: Readonly<Record<string, string>> = {},
  balances?: readonly AccountBalance[],
): BrowseAccountsView => {
  const rowsByType: Record<AccountGroupType, BrowseAccountRowView[]> = {
    asset: [],
    income: [],
    expense: [],
  };
  const balanceById = balances
    ? new Map(balances.map((item) => [item.id, item.balance]))
    : undefined;

  for (const account of accounts) {
    const type = resolveAccountType(account);
    if (type === "liability") continue;
    const rawBalance = balanceById
      ? balanceById.get(account.id)
      : account.balance;
    const formatted =
      rawBalance === undefined ? undefined : formatBalanceAmount(rawBalance);
    const incoming = type === "income" && formatted !== undefined;
    const resolved = resolveDisplayAccount(account);
    const amountLabel =
      formatted === undefined
        ? "—"
        : type === "income"
          ? `+${formatPesosBalance(Math.abs(Number(rawBalance)))}`
          : formatted;
    rowsByType[type].push({
      id: account.id,
      name: account.name,
      type,
      typeLabel: ACCOUNT_TYPE_LABELS[type],
      icon: resolved.icon,
      amountLabel,
      incoming,
      spentLabel: type === "expense" && formatted !== undefined,
      activityCopy: activityCopyByAccountId[account.id] ?? "",
    });
  }

  const groups = ACCOUNT_GROUP_DEFS.map((def) => ({
    ...def,
    rows: rowsByType[def.type],
  })).filter((group) => group.rows.length > 0);

  return { groups };
};

export const accountGroupsForFilter = (
  view: BrowseAccountsView,
  filter: AccountsFilter,
): BrowseAccountGroupView[] =>
  filter === "all"
    ? view.groups
    : view.groups.filter((group) => group.type === filter);

export const accountPreviewFor = (
  groups: readonly BrowseAccountGroupView[],
  selectedAccountId: string | null,
): BrowseAccountPreviewView | null => {
  if (selectedAccountId == null) return null;
  const row = groups
    .flatMap((group) => group.rows)
    .find((item) => item.id === selectedAccountId);
  if (!row || row.name.trim().length === 0) return { kind: "deleted" };
  return { kind: "account", row };
};

export const toggleAccountPreview = (
  selectedAccountId: string | null,
  tappedAccountId: string,
): string | null =>
  selectedAccountId === tappedAccountId ? null : tappedAccountId;

export const changeAccountsFilter = (
  state: AccountsViewState,
  filter: AccountsFilter,
): AccountsViewState => ({ ...state, filter, selectedAccountId: null });

export const selectAccountPreview = (
  state: AccountsViewState,
  accountId: string,
): AccountsViewState => ({
  ...state,
  selectedAccountId: toggleAccountPreview(state.selectedAccountId, accountId),
});

export const closeAccountPreview = (
  state: AccountsViewState,
): AccountsViewState => ({ ...state, selectedAccountId: null });

export const shouldDismissAccountPreviewOnKey = (
  selectedAccountId: string | null,
  key: string,
): boolean => selectedAccountId != null && key === "Escape";

export const shouldDismissAccountPreviewOnFocusLeave = (
  selectedAccountId: string | null,
  focusStayedWithPreview: boolean,
): boolean => selectedAccountId != null && !focusStayedWithPreview;
