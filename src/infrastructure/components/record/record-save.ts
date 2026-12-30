import type { CreateTransactionRequest } from "@/application/use-cases";
import {
  attemptKeyFor,
  fingerprintRecordPayload,
  validateRecordForm,
  type RecordState,
  type SaveAttempt,
} from "./record-view-model";

export const newIdempotencyKey = (): string => {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `record-${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

export const isDeviceOffline = (): boolean =>
  typeof navigator !== "undefined" && navigator.onLine === false;

export interface SaveRecordDeps {
  createTransaction: (request: CreateTransactionRequest) => Promise<unknown>;
  isOffline?: () => boolean;
  generateKey?: () => string;
}

export type SaveRecordResult =
  | { status: "invalid"; message: string; attempt: SaveAttempt | null }
  | { status: "failed"; attempt: SaveAttempt }
  | { status: "saved"; attempt: null };

// Keeps the same attempt key across failed/offline retries of the same values
// so a retry can never record the entry twice.
export const saveRecord = async (
  state: RecordState,
  previousAttempt: SaveAttempt | null,
  deps: SaveRecordDeps,
): Promise<SaveRecordResult> => {
  const validation = validateRecordForm(state);
  if (!validation.ok) {
    return {
      status: "invalid",
      message: validation.message,
      attempt: previousAttempt,
    };
  }

  const fingerprint = fingerprintRecordPayload(validation.payload);
  const attempt = attemptKeyFor(
    previousAttempt,
    fingerprint,
    deps.generateKey ?? newIdempotencyKey,
  );

  if ((deps.isOffline ?? isDeviceOffline)()) {
    return { status: "failed", attempt };
  }

  try {
    await deps.createTransaction({
      ...validation.payload,
      idempotencyKey: attempt.key,
    });
    return { status: "saved", attempt: null };
  } catch {
    return { status: "failed", attempt };
  }
};
