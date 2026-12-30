import {
  useAccountActions,
  useBrowseReversedActivity,
  useTransactionActions,
} from "@/infrastructure/hooks";
import { useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { useState } from "react";
import { BrowseActivityList } from "./browse-activity-list";
import { BrowseFilterRow } from "./browse-filter-row";
import { BrowseHeader } from "./browse-header";
import { buildBrowseView, type BrowseFilter } from "./browse-view-model";

export const BrowseContent = () => {
  const [filter, setFilter] = useState<BrowseFilter>("all");
  const { findAccountsInfinite } = useAccountActions();
  const { findTransactionsInfinite } = useTransactionActions();
  const reversedPairs = useBrowseReversedActivity();
  const { data: accountsData } = useSuspenseInfiniteQuery(
    findAccountsInfinite(),
  );
  const { data: transactionsData } = useSuspenseInfiniteQuery(
    findTransactionsInfinite(),
  );

  const accounts = accountsData.pages.flatMap((page) => page.items);
  const transactions = transactionsData.pages.flatMap((page) => page.items);
  const view = buildBrowseView(accounts, transactions, reversedPairs);
  const rows = view.rowsByFilter[filter];
  const monthTitle = view.monthLabel.split(" ")[0];
  const listLabel =
    filter === "reversed"
      ? "Reversed transactions"
      : `${monthTitle} transactions`;

  return (
    <>
      <BrowseHeader monthLabel={view.monthLabel} />
      <BrowseFilterRow filter={filter} onChange={setFilter} />
      <p className="cap browse-date-group">
        {view.monthName} · {filter === "reversed" ? "REVERSED" : "RECENT"}
      </p>
      {rows.length === 0 ? (
        <div className="browse-empty-block">
          <p className="browse-empty-title">
            {filter === "all" ? "No activity yet" : "No activity in this view"}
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
  );
};
