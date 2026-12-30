import { EmptyActivityBlock } from "../ui/empty-activity-block";
import { BrowseActivityList } from "./browse-activity-list";
import { BrowseFilterRow } from "./browse-filter-row";
import type { BrowseFilter, BrowseRowView } from "./browse-view-model";

interface BrowseActivityViewProps {
  monthLabel: string;
  monthName: string;
  filter: BrowseFilter;
  rows: BrowseRowView[];
  onFilterChange: (filter: BrowseFilter) => void;
}

export const BrowseActivityView = ({
  monthLabel,
  monthName,
  filter,
  rows,
  onFilterChange,
}: BrowseActivityViewProps) => {
  const monthTitle = monthLabel.split(" ")[0];
  const listLabel =
    filter === "reversed"
      ? "Reversed transactions"
      : `${monthTitle} transactions`;

  return (
    <>
      <BrowseFilterRow filter={filter} onChange={onFilterChange} />
      <p className="cap browse-date-group">
        {monthName} · {filter === "reversed" ? "REVERSED" : "RECENT"}
      </p>
      {rows.length === 0 ? (
        <EmptyActivityBlock
          title={filter === "all" ? undefined : "No activity in this view"}
          copy={filter === "all" ? undefined : null}
          className="browse-empty-block"
        />
      ) : (
        <BrowseActivityList rows={rows} ariaLabel={listLabel} />
      )}
    </>
  );
};
