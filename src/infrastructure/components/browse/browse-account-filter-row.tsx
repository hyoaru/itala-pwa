import {
  ACCOUNT_FILTERS,
  type AccountsFilter,
} from "./browse-accounts-view-model";

interface BrowseAccountFilterRowProps {
  filter: AccountsFilter;
  onChange: (filter: AccountsFilter) => void;
}

export const BrowseAccountFilterRow = ({
  filter,
  onChange,
}: BrowseAccountFilterRowProps) => (
  <div className="browse-filter-row" role="group" aria-label="Filter accounts">
    {ACCOUNT_FILTERS.map((option) => (
      <button
        key={option.key}
        type="button"
        className="it-chip"
        aria-pressed={filter === option.key}
        onClick={() => onChange(option.key)}
      >
        {option.label}
      </button>
    ))}
  </div>
);
