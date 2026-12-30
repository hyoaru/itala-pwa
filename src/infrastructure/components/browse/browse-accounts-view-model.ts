import type { Account } from "@/domain/entities";
import {
  ACCOUNT_TYPE_LABELS,
  accountIconKeyFor,
  accountTypeFor,
  type AccountIconKey,
  type AccountType,
} from "../ui/account-icon-key";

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
    const type = accountTypeFor(account.name);
    if (type === "liability") continue;
    const formatted = `₱${PESOS.format(Math.abs(Number(account.balance)))}`;
    const incoming = type === "income";
    rowsByType[type].push({
      id: account.id,
      name: account.name,
      type,
      typeLabel: ACCOUNT_TYPE_LABELS[type],
      icon: accountIconKeyFor(account.name, type),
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
