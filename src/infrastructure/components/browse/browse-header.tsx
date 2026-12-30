import { useNavigate } from "@tanstack/react-router";

interface BrowseHeaderProps {
  monthLabel: string;
}

export const BrowseHeader = ({ monthLabel }: BrowseHeaderProps) => {
  const navigate = useNavigate();

  return (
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
        <button type="button" aria-pressed="true">
          Activity
        </button>
        <button
          type="button"
          aria-pressed="false"
          onClick={() => navigate({ to: "/accounts" })}
        >
          Accounts
        </button>
      </div>
    </header>
  );
};
