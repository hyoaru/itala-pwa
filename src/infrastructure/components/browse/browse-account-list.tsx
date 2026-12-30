import { Fragment } from "react";
import { AccountIcon } from "../ui/account-icon";
import { BrowseAccountPreview } from "./browse-account-preview";
import type { BrowseAccountGroupView } from "./browse-accounts-view-model";

interface BrowseAccountListProps {
  groups: BrowseAccountGroupView[];
  selectedAccountId: string | null;
  onSelectAccount: (accountId: string) => void;
}

export const BrowseAccountList = ({
  groups,
  selectedAccountId,
  onSelectAccount,
}: BrowseAccountListProps) => (
  <>
    {groups.map((group) => (
      <Fragment key={group.type}>
        <p className="cap browse-date-group">{group.heading}</p>
        <ul className="browse-account-list" aria-label={group.listLabel}>
          {group.rows.map((row) => {
            const selected = selectedAccountId === row.id;
            return (
              <li key={row.id}>
                <button
                  type="button"
                  className="browse-account-row"
                  aria-pressed={selected}
                  onClick={() => onSelectAccount(row.id)}
                >
                  <AccountIcon icon={row.icon} />
                  <span className="browse-account-copy">
                    <span className="browse-account-name">{row.name}</span>
                    <span className="browse-account-meta">{row.typeLabel}</span>
                  </span>
                  <span
                    className={
                      row.incoming
                        ? "browse-account-amount browse-account-amount--in"
                        : "browse-account-amount"
                    }
                  >
                    {row.amountLabel}
                    {row.spentLabel && <small> spent</small>}
                  </span>
                </button>
                {selected && <BrowseAccountPreview row={row} />}
              </li>
            );
          })}
        </ul>
      </Fragment>
    ))}
  </>
);
