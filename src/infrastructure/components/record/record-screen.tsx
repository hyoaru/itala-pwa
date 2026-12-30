import {
  TransactionLockedError,
  TransactionRepositoryError,
  TransactionValidationError,
} from "@/application/ports/transaction-repository";
import {
  useAccountActions,
  useTransactionActions,
} from "@/infrastructure/hooks";
import { AsyncBoundary } from "../ui/async-boundary";
import { useMutation, useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { EntryRecordedScreen, RecordFormView } from "./record-content";
import {
  attemptKeyFor,
  buildConfirmationEntry,
  fingerprintRecordPayload,
  formatAmountInput,
  formatBrowseRecordedNote,
  initialRecordState,
  SWAP_BLOCKED_BY_SPLIT_MESSAGE,
  setRecordDirection,
  swapRecordAccounts,
  toggleRecordSplit,
  updateSplitDestination,
  validateRecordForm,
  type ConfirmationEntry,
  type RecordDirection,
  type RecordState,
  type RecordStatus,
  type SaveAttempt,
} from "./record-view-model";

const newIdempotencyKey = (): string => {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `record-${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

const saveErrorMessage = (error: unknown): string => {
  if (error instanceof TransactionValidationError) {
    return "Couldn't save this entry. Check the details and try again.";
  }
  if (error instanceof TransactionLockedError) {
    return "Another save is in progress. Slide to save again.";
  }
  if (error instanceof TransactionRepositoryError) {
    return "Couldn't save. Your entry is still here — slide to try again.";
  }
  return "Couldn't save. Your entry is still here — slide to try again.";
};

export const RecordScreen = () => (
  <AsyncBoundary classNames={{ base: "record-loading" }}>
    <RecordContent />
  </AsyncBoundary>
);

export const RecordContent = () => {
  const navigate = useNavigate();
  const { findAccountsInfinite } = useAccountActions();
  const { createTransaction } = useTransactionActions();
  const { data: accountsData } = useSuspenseInfiniteQuery(
    findAccountsInfinite(),
  );
  const accounts = accountsData.pages.flatMap((page) => page.items);
  const createTransactionMutation = useMutation(createTransaction());
  const [state, setState] = useState<RecordState>(() =>
    initialRecordState(accounts),
  );
  const [status, setStatus] = useState<RecordStatus | null>(null);
  const [slideValue, setSlideValue] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [savedEntry, setSavedEntry] = useState<ConfirmationEntry | null>(null);
  const attemptRef = useRef<SaveAttempt | null>(null);
  const savingRef = useRef(false);

  const clearError = () => {
    setStatus((previous) => (previous?.tone === "error" ? null : previous));
  };

  const handleDirectionChange = (direction: RecordDirection) => {
    if (direction === state.direction) return;
    setState((previous) => setRecordDirection(previous, direction, accounts));
    setStatus(null);
    setSlideValue(0);
  };

  const handleSwapAccounts = () => {
    if (state.splitActive) {
      setStatus({
        tone: "error",
        message: SWAP_BLOCKED_BY_SPLIT_MESSAGE,
      });
      return;
    }
    setState((previous) => swapRecordAccounts(previous));
    clearError();
  };

  const handleToggleSplit = () => {
    if (state.direction === "in") return;
    setState((previous) => toggleRecordSplit(previous, accounts));
    setSlideValue(0);
    clearError();
  };

  const handleSlideComplete = async (): Promise<boolean> => {
    if (savingRef.current) return false;
    const validation = validateRecordForm(state);
    setSlideValue(0);
    if (!validation.ok) {
      setStatus({ tone: "error", message: validation.message });
      return false;
    }
    const fingerprint = fingerprintRecordPayload(validation.payload);
    const attempt = attemptKeyFor(
      attemptRef.current,
      fingerprint,
      newIdempotencyKey,
    );
    attemptRef.current = attempt;
    savingRef.current = true;
    setIsSaving(true);
    setStatus(null);
    try {
      await createTransactionMutation.mutateAsync({
        ...validation.payload,
        idempotencyKey: attempt.key,
      });
      attemptRef.current = null;
      setSlideValue(0);
      setSavedEntry(buildConfirmationEntry(state, accounts));
      return true;
    } catch (error) {
      setStatus({ tone: "error", message: saveErrorMessage(error) });
      setSlideValue(0);
      return false;
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  };

  if (savedEntry) {
    return (
      <EntryRecordedScreen
        entry={savedEntry}
        onDone={() => navigate({ to: "/dashboard" })}
        onSeeInBrowse={() =>
          navigate({
            to: "/transactions",
            search: { recorded: formatBrowseRecordedNote(savedEntry) },
          })
        }
      />
    );
  }

  return (
    <RecordFormView
      state={state}
      accounts={accounts}
      status={status}
      slideValue={slideValue}
      isSaving={isSaving}
      onAmountChange={(value) => {
        setState((previous) => ({
          ...previous,
          amount: formatAmountInput(value),
        }));
        clearError();
      }}
      onDescriptionChange={(value) => {
        setState((previous) => ({ ...previous, description: value }));
        clearError();
      }}
      onOccurredAtChange={(value) => {
        setState((previous) => ({ ...previous, occurredAt: value }));
        clearError();
      }}
      onDirectionChange={handleDirectionChange}
      onSwapAccounts={handleSwapAccounts}
      onFromAccountChange={(accountId) => {
        setState((previous) => ({ ...previous, fromAccountId: accountId }));
        clearError();
      }}
      onToAccountChange={(accountId) => {
        setState((previous) => ({ ...previous, toAccountId: accountId }));
        clearError();
      }}
      onToggleSplit={handleToggleSplit}
      onSplitDestinationAccountChange={(index, accountId) => {
        setState((previous) =>
          updateSplitDestination(previous, index, { accountId }),
        );
        clearError();
      }}
      onSplitDestinationAmountChange={(index, value) => {
        setState((previous) =>
          updateSplitDestination(previous, index, {
            amount: formatAmountInput(value),
          }),
        );
        clearError();
      }}
      onSlideValueChange={setSlideValue}
      onSlideComplete={handleSlideComplete}
    />
  );
};
