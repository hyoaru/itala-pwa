import {
  useAccountActions,
  useTransactionActions,
} from "@/infrastructure/hooks";
import { AsyncBoundary } from "../ui/async-boundary";
import { useMutation, useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { EntryRecordedScreen, RecordFormView } from "./record-content";
import { saveRecord } from "./record-save";
import {
  buildConfirmationEntry,
  formatAmountInput,
  formatBrowseRecordedNote,
  initialRecordState,
  SWAP_BLOCKED_BY_SPLIT_MESSAGE,
  setRecordDirection,
  swapRecordAccounts,
  toggleRecordSplit,
  updateSplitDestination,
  type ConfirmationEntry,
  type RecordDirection,
  type RecordState,
  type RecordStatus,
  type SaveAttempt,
} from "./record-view-model";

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
  const [saveFailed, setSaveFailed] = useState(false);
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
    savingRef.current = true;
    setIsSaving(true);
    setSlideValue(0);
    try {
      const outcome = await saveRecord(state, attemptRef.current, {
        createTransaction: (request) =>
          createTransactionMutation.mutateAsync(request),
      });
      attemptRef.current = outcome.attempt;
      if (outcome.status === "invalid") {
        setStatus({ tone: "error", message: outcome.message });
        return false;
      }
      if (outcome.status === "failed") {
        setStatus(null);
        setSaveFailed(true);
        setSlideValue(0);
        return false;
      }
      setStatus(null);
      setSaveFailed(false);
      setSlideValue(0);
      setSavedEntry(buildConfirmationEntry(state, accounts));
      return true;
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
      saveFailed={saveFailed}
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
