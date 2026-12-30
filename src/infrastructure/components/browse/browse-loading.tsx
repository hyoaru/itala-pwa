import { LOADING_COPY } from "../state-copy";
import { SkeletonList } from "../ui/skeleton";
import {
  ACCOUNT_SKELETON_ROWS,
  BROWSE_SKELETON_ROWS,
} from "../ui/skeleton-rows";
import { BrowseAccountFilterRow } from "./browse-account-filter-row";
import type { BrowseTab } from "./browse-accounts-view-model";
import { BrowseFilterRow } from "./browse-filter-row";
import { BrowseHeader } from "./browse-header";

interface BrowseLoadingProps {
  initialTab?: BrowseTab;
  monthLabel: string;
  monthName: string;
}

const noop = () => undefined;

export const BrowseLoading = ({
  initialTab = "activity",
  monthLabel,
  monthName,
}: BrowseLoadingProps) => (
  <div className="browse-loading-region" aria-busy="true">
    <p className="it-visually-hidden" role="status" aria-live="polite">
      {initialTab === "accounts"
        ? LOADING_COPY.browseAccounts
        : LOADING_COPY.browseActivity}
    </p>
    <BrowseHeader
      monthLabel={monthLabel}
      view={initialTab}
      onViewChange={noop}
    />
    {initialTab === "activity" ? (
      <>
        <BrowseFilterRow filter="all" onChange={noop} />
        <p className="cap browse-date-group">{monthName} · RECENT</p>
        <SkeletonList
          ariaLabel="Loading activity"
          rows={BROWSE_SKELETON_ROWS}
        />
      </>
    ) : (
      <>
        <div className="browse-accounts-new">
          <span className="browse-accounts-new-link" aria-hidden="true">
            New account
          </span>
        </div>
        <BrowseAccountFilterRow filter="all" onChange={noop} />
        <p className="cap browse-date-group">ASSETS</p>
        <SkeletonList
          ariaLabel="Loading accounts"
          rows={ACCOUNT_SKELETON_ROWS}
          className="browse-account-skeleton-list"
        />
      </>
    )}
  </div>
);
