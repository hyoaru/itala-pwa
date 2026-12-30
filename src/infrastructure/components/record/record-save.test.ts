import { readFileSync } from "node:fs";
import { readFileSync as readText } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import type { CreateTransactionRequest } from "@/application/use-cases";
import { MockTransactionRepository } from "@/infrastructure/adapters/mock/transaction-repository";
import { mockAccounts } from "@/infrastructure/adapters/mock/seed";
import { saveRecord } from "./record-save";
import {
  initialRecordState,
  type RecordState,
  type SaveAttempt,
} from "./record-view-model";

const stateWith = (overrides: Partial<RecordState> = {}): RecordState => ({
  ...initialRecordState(mockAccounts()),
  ...overrides,
});

describe("saveRecord", () => {
  it("returns plain-words validation without generating a key or calling the API", async () => {
    const createTransaction = vi.fn();
    const generateKey = vi.fn(() => "key-1");
    const previous: SaveAttempt = { fingerprint: "prev", key: "old-key" };

    const outcome = await saveRecord(stateWith({ description: "" }), previous, {
      createTransaction,
      isOffline: () => false,
      generateKey,
    });

    expect(outcome).toEqual({
      status: "invalid",
      message: "Add a description before saving.",
      attempt: previous,
    });
    expect(generateKey).not.toHaveBeenCalled();
    expect(createTransaction).not.toHaveBeenCalled();
  });

  it("marks an offline attempt failed and reuses the same key on retry", async () => {
    const createTransaction = vi.fn().mockResolvedValue(undefined);
    const generateKey = vi.fn(() => "offline-key");
    const state = stateWith();

    const offline = await saveRecord(state, null, {
      createTransaction,
      isOffline: () => true,
      generateKey,
    });

    expect(offline).toEqual({
      status: "failed",
      attempt: { fingerprint: expect.any(String), key: "offline-key" },
    });
    expect(createTransaction).not.toHaveBeenCalled();

    const retry = await saveRecord(
      state,
      offline.status === "failed" ? offline.attempt : null,
      { createTransaction, isOffline: () => false, generateKey },
    );

    expect(retry).toEqual({ status: "saved", attempt: null });
    expect(generateKey).toHaveBeenCalledTimes(1);
    expect(createTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ idempotencyKey: "offline-key" }),
    );
  });

  it("retries after a failed request with the same key so the entry is never duplicated", async () => {
    const repository = new MockTransactionRepository(async () => "asset", []);
    const keys: string[] = [];
    let calls = 0;
    const createTransaction = async (request: CreateTransactionRequest) => {
      calls += 1;
      keys.push(request.idempotencyKey);
      const summary = await repository.create(request);
      if (calls === 1) {
        throw new Error("connection dropped after write");
      }
      return summary;
    };
    const generateKey = vi.fn(() => "retry-key-1");
    const state = stateWith();

    const first = await saveRecord(state, null, {
      createTransaction,
      isOffline: () => false,
      generateKey,
    });
    expect(first.status).toBe("failed");

    const second = await saveRecord(
      state,
      first.status === "failed" ? first.attempt : null,
      { createTransaction, isOffline: () => false, generateKey },
    );
    expect(second).toEqual({ status: "saved", attempt: null });

    expect(keys).toEqual(["retry-key-1", "retry-key-1"]);
    expect(generateKey).toHaveBeenCalledTimes(1);
    expect((await repository.find()).items).toHaveLength(1);
  });

  it("generates a fresh key only after the values change", async () => {
    const generateKey = vi
      .fn<() => string>()
      .mockReturnValueOnce("key-a")
      .mockReturnValueOnce("key-b");
    const createTransaction = vi.fn().mockRejectedValue(new Error("offline"));
    const state = stateWith();

    const first = await saveRecord(state, null, {
      createTransaction,
      isOffline: () => false,
      generateKey,
    });
    expect(first.status).toBe("failed");
    const changed = await saveRecord(
      { ...state, description: "Changed description" },
      first.status === "failed" ? first.attempt : null,
      { createTransaction, isOffline: () => false, generateKey },
    );

    expect(changed).toMatchObject({
      status: "failed",
      attempt: { key: "key-b" },
    });
    expect(generateKey).toHaveBeenCalledTimes(2);
  });
});

describe("record save-failed wiring", () => {
  const recordScreen = readFileSync(
    new URL("./record-screen.tsx", import.meta.url),
    "utf8",
  );
  const slideToSave = readFileSync(
    new URL("../ui/slide-to-save.tsx", import.meta.url),
    "utf8",
  );
  const recordContent = readText(
    new URL("./record-content.tsx", import.meta.url),
    "utf8",
  );

  it("snaps the slide back to zero on failure and only clears the notice on success", () => {
    expect(recordScreen).toContain("saveRecord(state, attemptRef.current");
    expect(recordScreen).toContain("setSaveFailed(true)");
    expect(recordScreen).toContain("setSaveFailed(false)");
    expect(recordScreen).toContain("setSlideValue(0)");
    expect(slideToSave).toContain("onValueChange(0)");
    expect(recordContent).toContain("saveFailed && (");
    expect(recordContent).toContain("SAVE_FAILED_NOTICE");
    expect(recordContent.indexOf("save-error")).toBeLessThan(
      recordContent.indexOf("<SlideToSave"),
    );
  });
});
