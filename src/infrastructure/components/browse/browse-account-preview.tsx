import { Link } from "@tanstack/react-router";
import { AccountIcon } from "../ui/account-icon";
import type { BrowseAccountRowView } from "./browse-accounts-view-model";

interface BrowseAccountPreviewProps {
  row: BrowseAccountRowView;
}

export const BrowseAccountPreview = ({ row }: BrowseAccountPreviewProps) => (
  <section
    className="browse-account-preview"
    role="region"
    aria-label={`${row.name} preview`}
    aria-live="polite"
  >
    <AccountIcon icon={row.icon} />
    <div className="browse-account-preview__copy">
      <div className="browse-account-preview__top">
        <strong className="browse-account-preview__name">{row.name}</strong>
        <span className="browse-account-preview__type">{row.typeLabel}</span>
      </div>
      <p
        className={
          row.incoming
            ? "browse-account-preview__amount browse-account-preview__amount--in"
            : "browse-account-preview__amount"
        }
      >
        {row.amountLabel}
        {row.spentLabel && <small> spent</small>}
      </p>
      {row.activityCopy && (
        <p className="browse-account-preview__meta">{row.activityCopy}</p>
      )}
      <Link
        to="/accounts/$accountId/manage"
        params={{ accountId: row.id }}
        className="browse-account-preview__manage"
      >
        Manage account
      </Link>
    </div>
  </section>
);

export const BrowseAccountPreviewDeleted = () => (
  <section
    className="browse-account-preview browse-account-preview--deleted"
    role="region"
    aria-label="Deleted account preview"
    aria-live="polite"
  >
    <p className="browse-account-preview__deleted">Deleted account</p>
  </section>
);
