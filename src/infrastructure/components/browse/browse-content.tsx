import {
  useAccountActions,
  useBrowseAccountActivity,
  useBrowseReversedActivity,
  useDashboardActions,
  useTransactionActions,
} from "@/infrastructure/hooks";
import {
  useSuspenseInfiniteQuery,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useCallback, useState } from "react";
import { BrowseAccountFilterRow } from "./browse-account-filter-row";
import { BrowseAccountList } from "./browse-account-list";
import {
  accountGroupsForFilter,
  buildBrowseAccountsView,
  buildStatementActivityCopy,
  changeAccountsFilter,
  closeAccountPreview,
  INITIAL_ACCOUNTS_VIEW_STATE,
  selectAccountPreview,
  type AccountsFilter,
  type AccountsViewState,
  type BrowseTab,
} from "./browse-accounts-view-model";
import { BrowseActivityView } from "./browse-activity-view";
import { BrowseHeader } from "./browse-header";
import { buildBrowseView, type BrowseFilter } from "./browse-view-model";

interface BrowseContentProps {
  recordedMessage?: string;
  initialTab?: BrowseTab;
}

export const BrowseContent = ({
  recordedMessage,
  initialTab = "activity",
}: BrowseContentProps) => {
  const [filter, setFilter] = useState<BrowseFilter>("all");
  const [tab, setTab] = useState<BrowseTab>(initialTab);
  const [accountState, setAccountState] = useState<AccountsViewState>(
    INITIAL_ACCOUNTS_VIEW_STATE,
  );
  const { findAccountsInfinite } = useAccountActions();
  const { findTransactionsInfinite } = useTransactionActions();
  const { findDashboard } = useDashboardActions();
  const reversedActivity = useBrowseReversedActivity();
  const accountActivity = useBrowseAccountActivity(
    accountState.selectedAccountId,
  );
  const { data: accountsData } = useSuspenseInfiniteQuery(
    findAccountsInfinite(),
  );
  const { data: transactionsData } = useSuspenseInfiniteQuery(
    findTransactionsInfinite(),
  );
  const { data: dashboard } = useSuspenseQuery(findDashboard());

  const accounts = accountsData.pages.flatMap((page) => page.items);
  const transactions = transactionsData.pages.flatMap((page) => page.items);
  const reversedRows = reversedActivity.data.pages.flatMap(
    (page) => page.items,
  );
  const view = buildBrowseView(accounts, transactions, reversedRows);
  const selectedActivityCopy = buildStatementActivityCopy(
    accountActivity.entries,
    accountActivity.fallbackCopy,
    accounts,
  );
  const accountsView = buildBrowseAccountsView(
    accounts,
    accountState.selectedAccountId
      ? { [accountState.selectedAccountId]: selectedActivityCopy }
      : {},
    dashboard,
  );
  const visibleAccountGroups = accountGroupsForFilter(
    accountsView,
    accountState.filter,
  );
  const rows = view.rowsByFilter[filter];

  const handleViewChange = (next: BrowseTab) => {
    if (next === tab) return;
    setTab(next);
    setAccountState(INITIAL_ACCOUNTS_VIEW_STATE);
  };

  const handleAccountFilterChange = (next: AccountsFilter) => {
    setAccountState((state) => changeAccountsFilter(state, next));
  };

  const handleSelectAccount = useCallback((accountId: string) => {
    setAccountState((state) => selectAccountPreview(state, accountId));
  }, []);

  const handleCloseAccountPreview = useCallback(() => {
    setAccountState(closeAccountPreview);
  }, []);

  return (
    <>
      <BrowseHeader
        monthLabel={view.monthLabel}
        view={tab}
        onViewChange={handleViewChange}
      />
      {recordedMessage && (
        <p className="browse-status" role="status" aria-live="polite">
          {recordedMessage}
        </p>
      )}
      {tab === "activity" ? (
        <BrowseActivityView
          monthLabel={view.monthLabel}
          monthName={view.monthName}
          filter={filter}
          rows={rows}
          onFilterChange={setFilter}
        />
      ) : (
        <>
          <div className="browse-accounts-new">
            <Link to="/accounts/new" className="browse-accounts-new-link">
              New account
            </Link>
          </div>
          <BrowseAccountFilterRow
            filter={accountState.filter}
            onChange={handleAccountFilterChange}
          />
          <BrowseAccountList
            groups={visibleAccountGroups}
            selectedAccountId={accountState.selectedAccountId}
            previewLoading={accountActivity.isLoading}
            onSelectAccount={handleSelectAccount}
            onClosePreview={handleCloseAccountPreview}
          />
        </>
      )}
    </>
  );
};
