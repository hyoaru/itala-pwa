import { Link } from "@tanstack/react-router";
import { AccountIcon } from "../ui/account-icon";
import type { BrowseRowView } from "./browse-view-model";

interface BrowseActivityListProps {
  rows: BrowseRowView[];
  ariaLabel: string;
}

export const BrowseActivityList = ({
  rows,
  ariaLabel,
}: BrowseActivityListProps) => (
  <ul className="browse-list" aria-label={ariaLabel}>
    {rows.map((row) => (
      <li key={row.id}>
        <Link
          to="/transactions/$transactionId"
          params={{ transactionId: row.transactionId }}
          search={{ occurred_at: row.occurredAt.toISOString() }}
          className="browse-activity-link"
        >
          <span className="it-row">
            <AccountIcon icon={row.icon} />
            <span className="it-row__copy">
              <span className="it-row__title">{row.title}</span>
              <span className="it-row__meta">{row.metaLabel}</span>
            </span>
            <span
              className={
                row.incoming
                  ? "it-row__amount it-row__amount--in"
                  : "it-row__amount"
              }
            >
              {row.amountLabel}
            </span>
          </span>
        </Link>
      </li>
    ))}
  </ul>
);
