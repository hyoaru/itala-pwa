import type { Account, Transaction } from "@/domain/entities";
import {
  ACCOUNT_TYPE_LABELS,
  accountIconKeyFor,
  accountTypeFor,
  resolveAccountIconKey,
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

const PESOS = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const SHORT_DATE = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

const resolveAccountType = (account: Account): AccountType =>
  account.type ?? accountTypeFor(account.name);

const resolveAccountIcon = (
  account: Account,
  type: AccountType,
): AccountIconKey => {
  if (account.icon !== undefined) {
    return resolveAccountIconKey(type, account.icon);
  }
  if (account.type) {
    return resolveAccountIconKey(type);
  }
  return accountIconKeyFor(account.name, type);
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
      ? `${SHORT_DATE.format(entry.occurredAt)} ${description.toLowerCase()}`
      : description;
  });

  if (parts.length === 1) {
    return `${parts[0]} · ${SHORT_DATE.format(newestFirst[0].occurredAt)}`;
  }

  return parts.join(" · ");
};

export const buildBrowseAccountsView = (
  accounts: readonly Account[],
  activityCopyByAccountId: Readonly<Record<string, string>> = {},
): BrowseAccountsView => {
  const rowsByType: Record<AccountGroupType, BrowseAccountRowView[]> = {
    asset: [],
    income: [],
    expense: [],
  };

  for (const account of accounts) {
    const type = resolveAccountType(account);
    if (type === "liability") continue;
    const formatted = `₱${PESOS.format(Math.abs(Number(account.balance)))}`;
    const incoming = type === "income";
    rowsByType[type].push({
      id: account.id,
      name: account.name,
      type,
      typeLabel: ACCOUNT_TYPE_LABELS[type],
      icon: resolveAccountIcon(account, type),
      amountLabel: incoming ? `+${formatted}` : formatted,
      incoming,
      spentLabel: type === "expense",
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
