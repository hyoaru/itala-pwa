import { BROWSE_FILTERS, type BrowseFilter } from "./browse-view-model";

interface BrowseFilterRowProps {
  filter: BrowseFilter;
  onChange: (filter: BrowseFilter) => void;
}

export const BrowseFilterRow = ({ filter, onChange }: BrowseFilterRowProps) => (
  <div className="browse-filter-row" role="group" aria-label="Filter activity">
    {BROWSE_FILTERS.map((option) => (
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
