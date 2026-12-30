import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { AccountIcon } from "../ui/account-icon";
import { Dock } from "../ui/dock";
import type { DetailView } from "./detail-view-model";

const BackIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    aria-hidden="true"
  >
    <path d="m14.5 5-7 7 7 7" />
  </svg>
);

const ChevronRightIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="m9 6 6 6-6 6" />
  </svg>
);

interface DetailHeaderProps {
  title?: string;
}

export const DetailHeader = ({
  title = "A closer look",
}: DetailHeaderProps) => (
  <>
    <p className="detail-greeting">One clear record</p>
    <div className="screen-head detail-heading">
      <h1 className="page-title">{title}</h1>
      <Link
        to="/transactions"
        className="icon-button"
        aria-label="Back to Browse"
      >
        <BackIcon />
      </Link>
    </div>
  </>
);

interface TransactionDetailViewProps {
  view: DetailView;
  onReverse?: () => void;
  isReversing?: boolean;
  reverseStatus?: string;
}

export const TransactionDetailView = ({
  view,
  onReverse,
  isReversing = false,
  reverseStatus,
}: TransactionDetailViewProps) => (
  <>
    <DetailHeader />
    <section className="detail-hero" aria-label={view.heroAriaLabel}>
      <span className="detail-mark" aria-hidden="true">
        {view.mark}
      </span>
      <h2 className="detail-name">{view.description}</h2>
      <p className="detail-date">{view.dateTypeLabel}</p>
      <p className="detail-amount">{view.amountLabel}</p>
    </section>
    {view.notice && (
      <section className="rev-notice" aria-label={view.notice.ariaLabel}>
        <div className="rev-notice__copy">
          <p className="rev-notice__title">{view.notice.title}</p>
          <p className="rev-notice__text">{view.notice.text}</p>
        </div>
        <Link
          to="/transactions/$transactionId"
          params={{ transactionId: view.notice.linkTransactionId }}
          search={
            view.notice.linkOccurredAt
              ? { occurred_at: view.notice.linkOccurredAt.toISOString() }
              : undefined
          }
          className="quiet-link"
        >
          {view.notice.linkLabel}
          <ChevronRightIcon />
        </Link>
      </section>
    )}
    <dl className="detail-lines">
      {view.lines.map((line) => (
        <div className="detail-line" key={line.key}>
          {line.kind === "account" ? (
            <dt>
              {line.icon && <AccountIcon icon={line.icon} size="sm" />}
              {line.label}
            </dt>
          ) : (
            <dt>{line.label}</dt>
          )}
          {line.kind === "account" ? (
            <dd
              className={
                line.incoming
                  ? "detail-line__amount money-in"
                  : "detail-line__amount"
              }
            >
              {line.value}
            </dd>
          ) : (
            <dd>{line.value}</dd>
          )}
        </div>
      ))}
    </dl>
    <p className="flow-explanation">{view.explanation}</p>
    {view.reverseAction.kind === "enabled" && (
      <button
        type="button"
        className="it-btn"
        onClick={onReverse}
        disabled={isReversing}
      >
        {view.reverseAction.label}
      </button>
    )}
    {view.reverseAction.kind === "disabled" && (
      <button type="button" className="it-btn" disabled>
        {view.reverseAction.label}
      </button>
    )}
    {reverseStatus && (
      <p className="detail-status" role="status" aria-live="polite">
        {reverseStatus}
      </p>
    )}
  </>
);

export const DetailShell = ({ children }: { children: ReactNode }) => (
  <div className="detail-screen">
    <div className="detail-scroll">
      <div className="detail-pad">{children}</div>
    </div>
    <Dock active="browse" quietActive />
  </div>
);
