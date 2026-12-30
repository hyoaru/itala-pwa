import { Link } from "@tanstack/react-router";
import { AccountIcon } from "../ui/account-icon";
import type { HomeActivityRow } from "./home-view-model";

interface RecentActivityProps {
  rows: HomeActivityRow[];
}

export const RecentActivity = ({ rows }: RecentActivityProps) => (
  <section aria-labelledby="home-recent-activity">
    <div className="home-section-heading">
      <h2 id="home-recent-activity" className="section-title">
        Recent activity
      </h2>
      <Link to="/transactions" className="home-section-link">
        See all
      </Link>
    </div>
    {rows.length === 0 ? (
      <div className="home-empty-block">
        <p className="title">No activity yet</p>
        <p className="home-empty-copy">
          Your transactions will appear here once you record money in or out.
        </p>
      </div>
    ) : (
      <ul className="home-transaction-list" aria-label="Recent activity">
        {rows.map((row) => (
          <li key={row.id}>
            <Link
              to="/transactions/$transactionId"
              params={{ transactionId: row.id }}
              className="home-activity-link"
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
    )}
  </section>
);
