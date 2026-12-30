import type { BrowseTab } from "./browse-accounts-view-model";

interface BrowseHeaderProps {
  monthLabel: string;
  view: BrowseTab;
  onViewChange: (view: BrowseTab) => void;
}

export const BrowseHeader = ({
  monthLabel,
  view,
  onViewChange,
}: BrowseHeaderProps) => (
  <header>
    <div className="browse-brand">
      <span className="browse-wordmark">Itala</span>
      <span className="browse-month-note">{monthLabel}</span>
    </div>
    <p className="browse-greeting">Your money in motion</p>
    <div className="browse-title-row">
      <h1 className="page-title">Browse</h1>
    </div>
    <div className="browse-view-switch" role="group" aria-label="Browse view">
      <button
        type="button"
        aria-pressed={view === "activity"}
        onClick={() => onViewChange("activity")}
      >
        Activity
      </button>
      <button
        type="button"
        aria-pressed={view === "accounts"}
        onClick={() => onViewChange("accounts")}
      >
        Accounts
      </button>
    </div>
  </header>
);
