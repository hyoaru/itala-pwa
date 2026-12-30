import { cn } from "@heroui/styles";
import { useEffect, useRef } from "react";

interface ConfirmationProps {
  description: string;
  amountLabel: string;
  accountName: string;
  dateLabel: string;
  incoming?: boolean;
  note?: string;
  onDone: () => void;
  onSeeInBrowse: () => void;
}

export const Confirmation = ({
  description,
  amountLabel,
  accountName,
  dateLabel,
  incoming = false,
  note,
  onDone,
  onSeeInBrowse,
}: ConfirmationProps) => {
  const doneRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    doneRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <section
      className="it-confirmation is-entering"
      role="dialog"
      aria-modal="false"
      aria-labelledby="entry-title"
    >
      <span className="it-confirmation__seal" aria-hidden="true">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m5 12 4.2 4.2L19 6.5" />
        </svg>
      </span>
      <p className="it-confirmation__eyebrow" id="entry-title">
        Entry recorded
      </p>
      <p
        className={cn(
          "it-confirmation__amount saved-amount",
          incoming && "it-confirmation__amount--in money-in",
        )}
      >
        {amountLabel}
      </p>
      <p className="it-confirmation__meta">
        <strong>{description}</strong> · {accountName}
        <br />
        {dateLabel}
      </p>
      {note && <p className="it-confirmation__note">{note}</p>}
      <div className="it-confirmation__actions">
        <button
          className="it-confirmation__done"
          type="button"
          ref={doneRef}
          onClick={onDone}
        >
          Done
        </button>
        <button
          className="it-confirmation__browse"
          type="button"
          onClick={onSeeInBrowse}
        >
          See it in Browse
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M5 12h13m-5-5 5 5-5 5" />
          </svg>
        </button>
      </div>
      <span className="it-visually-hidden" role="status" aria-live="polite">
        Entry recorded
      </span>
    </section>
  );
};
