import { AccountIcon } from "../ui/account-icon";
import type { BrowseAccountRowView } from "./browse-accounts-view-model";

interface BrowseAccountPreviewProps {
  row: BrowseAccountRowView;
}

export const BrowseAccountPreview = ({ row }: BrowseAccountPreviewProps) => (
  <section
    className="browse-account-preview"
    aria-label={`${row.name} · ${row.typeLabel} preview`}
    aria-live="polite"
  >
    <div className="browse-account-preview__top">
      <AccountIcon icon={row.icon} />
      <div className="browse-account-preview__title">
        <strong className="browse-account-preview__name">{row.name}</strong>
        <span className="browse-account-preview__type">{row.typeLabel}</span>
      </div>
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
  </section>
);
