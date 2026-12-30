import {
  useAccountActions,
  useBrowseAccountActivity,
  useBrowseReversedActivity,
  useTransactionActions,
} from "@/infrastructure/hooks";
import { useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useCallback, useState } from "react";
import { BrowseAccountFilterRow } from "./browse-account-filter-row";
import { BrowseAccountList } from "./browse-account-list";
import {
  accountGroupsForFilter,
  buildAccountActivityCopy,
  buildBrowseAccountsView,
  changeAccountsFilter,
  closeAccountPreview,
  INITIAL_ACCOUNTS_VIEW_STATE,
  selectAccountPreview,
  type AccountsFilter,
  type AccountsViewState,
  type BrowseTab,
} from "./browse-accounts-view-model";
import { BrowseActivityList } from "./browse-activity-list";
import { BrowseFilterRow } from "./browse-filter-row";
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
  const reversedPairs = useBrowseReversedActivity();
  const accountActivity = useBrowseAccountActivity(
    accountState.selectedAccountId,
  );
  const { data: accountsData } = useSuspenseInfiniteQuery(
    findAccountsInfinite(),
  );
  const { data: transactionsData } = useSuspenseInfiniteQuery(
    findTransactionsInfinite(),
  );

  const accounts = accountsData.pages.flatMap((page) => page.items);
  const transactions = transactionsData.pages.flatMap((page) => page.items);
  const view = buildBrowseView(accounts, transactions, reversedPairs);
  const selectedActivityCopy = buildAccountActivityCopy(
    accountActivity.entries,
    accountActivity.fallbackCopy,
  );
  const accountsView = buildBrowseAccountsView(
    accounts,
    accountState.selectedAccountId
      ? { [accountState.selectedAccountId]: selectedActivityCopy }
      : {},
  );
  const visibleAccountGroups = accountGroupsForFilter(
    accountsView,
    accountState.filter,
  );
  const rows = view.rowsByFilter[filter];
  const monthTitle = view.monthLabel.split(" ")[0];
  const listLabel =
    filter === "reversed"
      ? "Reversed transactions"
      : `${monthTitle} transactions`;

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
        <>
          <BrowseFilterRow filter={filter} onChange={setFilter} />
          <p className="cap browse-date-group">
            {view.monthName} · {filter === "reversed" ? "REVERSED" : "RECENT"}
          </p>
          {rows.length === 0 ? (
            <div className="browse-empty-block">
              <p className="browse-empty-title">
                {filter === "all"
                  ? "No activity yet"
                  : "No activity in this view"}
              </p>
              {filter === "all" && (
                <p className="browse-empty-copy">
                  Your transactions will appear here once you record money in or
                  out.
                </p>
              )}
            </div>
          ) : (
            <BrowseActivityList rows={rows} ariaLabel={listLabel} />
          )}
        </>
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
            onSelectAccount={handleSelectAccount}
            onClosePreview={handleCloseAccountPreview}
          />
        </>
      )}
    </>
  );
};
