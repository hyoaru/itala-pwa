import { cn } from "@heroui/styles";
import { Link } from "@tanstack/react-router";
import type { Account } from "@/domain/entities";
import { SAVE_FAILED_NOTICE } from "../state-copy";
import { AccountIcon } from "../ui/account-icon";
import { Confirmation } from "../ui/confirmation";
import { Dock } from "../ui/dock";
import { SlideToSave } from "../ui/slide-to-save";
import {
  accountTileFor,
  formatDateTimeDisplay,
  splitCaptionFor,
  splitToggleLabelFor,
  type ConfirmationEntry,
  type RecordAccountTileView,
  type RecordDirection,
  type RecordState,
  type RecordStatus,
} from "./record-view-model";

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

const CalendarIcon = () => (
  <svg
    className="datetime-icon"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
    <path d="M8 3v4M16 3v4M3.5 10h17" />
  </svg>
);

const ChevronDownIcon = () => (
  <svg
    className="account-pick__chevron"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="m6 9 6 6 6-6" />
  </svg>
);

const SwapIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M4 8h14l-3-3M20 16H6l3 3" />
  </svg>
);

const SplitIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M5 12h5l4-4h4M10 12l4 4h4" />
    <path d="m15 5 3 3-3 3M15 13l3 3-3 3" />
  </svg>
);

const DESTINATION_ORDINALS = [
  "First",
  "Second",
  "Third",
  "Fourth",
  "Fifth",
  "Sixth",
  "Seventh",
  "Eighth",
  "Ninth",
  "Tenth",
] as const;

const destinationOrdinal = (index: number): string =>
  DESTINATION_ORDINALS[index] ?? `Destination ${index + 1}`;

interface AccountPickProps {
  kicker: string;
  label: string;
  tile: RecordAccountTileView;
  accounts: readonly Account[];
  onChange: (accountId: string) => void;
}

const AccountPick = ({
  kicker,
  label,
  tile,
  accounts,
  onChange,
}: AccountPickProps) => (
  <label className="account-pick">
    {tile.icon && <AccountIcon icon={tile.icon} />}
    <span className="account-pick__copy">
      <span className="account-pick__kicker">{kicker}</span>
      <span className="account-pick__name">{tile.name}</span>
    </span>
    <ChevronDownIcon />
    <select
      className="account-pick__select"
      aria-label={label}
      value={tile.id}
      onChange={(event) => onChange(event.currentTarget.value)}
    >
      {!tile.id && <option value="">Choose account</option>}
      {accounts.map((account) => (
        <option key={account.id} value={account.id}>
          {account.name}
        </option>
      ))}
    </select>
  </label>
);

export interface RecordFormViewProps {
  state: RecordState;
  accounts: readonly Account[];
  status?: RecordStatus | null;
  saveFailed?: boolean;
  slideValue: number;
  isSaving?: boolean;
  onAmountChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onOccurredAtChange: (value: string) => void;
  onDirectionChange: (direction: RecordDirection) => void;
  onSwapAccounts: () => void;
  onFromAccountChange: (accountId: string) => void;
  onToAccountChange: (accountId: string) => void;
  onToggleSplit: () => void;
  onSplitDestinationAccountChange?: (index: number, accountId: string) => void;
  onSplitDestinationAmountChange?: (index: number, value: string) => void;
  onSlideValueChange: (value: number) => void;
  onSlideComplete: () => boolean | Promise<boolean>;
}

export const RecordFormView = ({
  state,
  accounts,
  status,
  saveFailed = false,
  slideValue,
  isSaving = false,
  onAmountChange,
  onDescriptionChange,
  onOccurredAtChange,
  onDirectionChange,
  onSwapAccounts,
  onFromAccountChange,
  onToAccountChange,
  onToggleSplit,
  onSplitDestinationAccountChange = () => undefined,
  onSplitDestinationAmountChange = () => undefined,
  onSlideValueChange,
  onSlideComplete,
}: RecordFormViewProps) => {
  const fromTile = accountTileFor(accounts, state.fromAccountId);
  const toTile = accountTileFor(accounts, state.toAccountId);
  const dateDisplay = formatDateTimeDisplay(state.occurredAt);
  const moneyIn = state.direction === "in";
  const splitOpen = state.splitActive && !moneyIn;
  const splitCaption = splitCaptionFor(state, accounts);

  return (
    <div className="record-screen">
      <div className="record-scroll">
        <div className="record-pad">
          <div className="screen-head record-top">
            <h1 className="page-title">Record</h1>
            <Link
              to="/dashboard"
              className="icon-button"
              aria-label="Back to home"
            >
              <BackIcon />
            </Link>
          </div>
          <p className="record-intro">Start with the amount.</p>
          <form
            className="record-form"
            onSubmit={(event) => event.preventDefault()}
          >
            <div className="amount-panel">
              <label className="it-field__label" htmlFor="record-amount">
                Amount
              </label>
              <div className="amount-field">
                <span className="currency" aria-hidden="true">
                  ₱
                </span>
                <input
                  className="amount-input"
                  id="record-amount"
                  name="amount"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  value={state.amount}
                  aria-label="Amount in pesos"
                  onChange={(event) =>
                    onAmountChange(event.currentTarget.value)
                  }
                />
              </div>
            </div>
            <section
              className="record-details"
              aria-label="Description and date and time"
            >
              <div className="desc-row">
                <label className="it-field">
                  <span className="it-field__label">
                    Description <span className="it-required">Required</span>
                  </span>
                  <input
                    className="it-field__control"
                    id="record-description"
                    name="description"
                    type="text"
                    value={state.description}
                    placeholder="Add a description"
                    required
                    onChange={(event) =>
                      onDescriptionChange(event.currentTarget.value)
                    }
                  />
                </label>
                <label className="it-field">
                  <span className="it-field__label">
                    Date &amp; time{" "}
                    <span className="it-required">Required</span>
                  </span>
                  <span className="datetime-control">
                    <span
                      className={
                        dateDisplay
                          ? "datetime-value"
                          : "datetime-value is-empty"
                      }
                    >
                      {dateDisplay || "Choose date & time"}
                    </span>
                    <CalendarIcon />
                    <input
                      className="datetime-input"
                      id="record-date"
                      name="date"
                      type="datetime-local"
                      value={state.occurredAt}
                      required
                      aria-label="Date and time"
                      onClick={(event) => {
                        if (
                          typeof event.currentTarget.showPicker === "function"
                        ) {
                          try {
                            event.currentTarget.showPicker();
                          } catch {
                            // The browser may refuse showPicker outside a native gesture.
                          }
                        }
                      }}
                      onChange={(event) =>
                        onOccurredAtChange(event.currentTarget.value)
                      }
                    />
                  </span>
                </label>
              </div>
            </section>
            <div
              className="type-switch"
              role="group"
              aria-label="Transaction type"
            >
              <button
                type="button"
                aria-pressed={!moneyIn}
                onClick={() => onDirectionChange("out")}
              >
                Money out
              </button>
              <button
                type="button"
                aria-pressed={moneyIn}
                onClick={() => onDirectionChange("in")}
              >
                Money in
              </button>
            </div>
            <section className="record-section" aria-label="Account flow">
              <div className="record-section-head">
                <h2 className="section-title">From pays · To receives</h2>
                <button
                  className="swap-button"
                  type="button"
                  onClick={onSwapAccounts}
                >
                  <SwapIcon />
                  Switch accounts
                </button>
              </div>
              <div className={cn("flow-grid", splitOpen && "is-split")}>
                <AccountPick
                  kicker="From pays"
                  label="From pays account"
                  tile={fromTile}
                  accounts={accounts}
                  onChange={onFromAccountChange}
                />
                {!splitOpen && (
                  <AccountPick
                    kicker="To receives"
                    label="To receives account"
                    tile={toTile}
                    accounts={accounts}
                    onChange={onToAccountChange}
                  />
                )}
              </div>
              <div className="quiet-row">
                <button
                  className="quiet-action"
                  type="button"
                  aria-pressed={state.splitActive}
                  disabled={moneyIn}
                  onClick={onToggleSplit}
                >
                  <SplitIcon />
                  <span>{splitToggleLabelFor(state)}</span>
                </button>
              </div>
              {splitOpen && (
                <div className="split-panel" aria-label="Split destinations">
                  <p className="split-caption">{splitCaption}</p>
                  {state.splitDestinations.map((destination, index) => {
                    const tile = accountTileFor(
                      accounts,
                      destination.accountId,
                    );
                    const ordinal = destinationOrdinal(index);
                    return (
                      <div className="split-row" key={destination.id}>
                        <span className="split-control">
                          {tile.icon && <AccountIcon icon={tile.icon} />}
                          <select
                            className="it-field__control"
                            aria-label={`${ordinal} destination account`}
                            value={destination.accountId}
                            onChange={(event) =>
                              onSplitDestinationAccountChange(
                                index,
                                event.currentTarget.value,
                              )
                            }
                          >
                            {!destination.accountId && (
                              <option value="">Choose account</option>
                            )}
                            {accounts.map((account) => (
                              <option key={account.id} value={account.id}>
                                {account.name}
                              </option>
                            ))}
                          </select>
                        </span>
                        <input
                          className="it-field__control split-amount"
                          type="text"
                          inputMode="decimal"
                          autoComplete="off"
                          value={destination.amount}
                          aria-label={`${ordinal} destination amount`}
                          onChange={(event) =>
                            onSplitDestinationAmountChange(
                              index,
                              event.currentTarget.value,
                            )
                          }
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
            <p
              className={cn(
                "record-status",
                status?.tone === "error" && "is-error",
              )}
              role="status"
              aria-live="polite"
            >
              {status?.message ?? ""}
            </p>
          </form>
        </div>
      </div>
      <div className="commit">
        {saveFailed && (
          <div className="save-error" role="status" aria-live="polite">
            <p className="save-error__title">{SAVE_FAILED_NOTICE.title}</p>
            <p className="save-error__copy">{SAVE_FAILED_NOTICE.message}</p>
          </div>
        )}
        <SlideToSave
          value={slideValue}
          onValueChange={onSlideValueChange}
          onComplete={onSlideComplete}
          disabled={isSaving}
        />
      </div>
      <Dock active="record" quietActive />
    </div>
  );
};

interface EntryRecordedScreenProps {
  entry: ConfirmationEntry;
  onDone: () => void;
  onSeeInBrowse: () => void;
}

export const EntryRecordedScreen = ({
  entry,
  onDone,
  onSeeInBrowse,
}: EntryRecordedScreenProps) => (
  <div className="record-screen record-screen--saved">
    <div className="saved-screen">
      <Confirmation
        description={entry.description}
        amountLabel={entry.amountLabel}
        accountName={entry.accountName}
        dateLabel={entry.dateLabel}
        incoming={entry.incoming}
        note={entry.note}
        onDone={onDone}
        onSeeInBrowse={onSeeInBrowse}
      />
    </div>
  </div>
);
