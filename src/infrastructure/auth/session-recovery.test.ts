import { SESSION_ENDED_NOTICE } from "@/infrastructure/components/auth-copy";
import { AuthenticatedSession } from "@/domain/entities";
import {
  readSignInReturnPath,
  rememberSignInNotice,
  resetAuthFlow,
  takeSignInNotice,
  takeSignInReturnPath,
} from "@/infrastructure/stores/auth-flow";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RefreshQueue } from "./refresh-queue";
import { isProtectedAppPath, safeInternalPath } from "./return-path";
import { rememberSessionEnded } from "./session-recovery";
import {
  clearSessionTokens,
  getSessionEpoch,
  writeSessionTokens,
  type TokenStorage,
} from "./session-tokens";

const fakeStorage = (): TokenStorage => {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
    removeItem: (key) => {
      values.delete(key);
    },
  };
};

describe("safe internal return paths", () => {
  it("keeps internal screen paths with their search and hash", () => {
    expect(
      safeInternalPath(
        "/transactions/mock-txn-groceries?occurred_at=2026-11-20T00%3A00%3A00.000Z",
      ),
    ).toBe(
      "/transactions/mock-txn-groceries?occurred_at=2026-11-20T00%3A00%3A00.000Z",
    );
    expect(safeInternalPath("/settings")).toBe("/settings");
    expect(safeInternalPath("/transactions/new")).toBe("/transactions/new");
  });

  it("rejects external, protocol-relative, auth and malformed paths", () => {
    expect(safeInternalPath("https://example.com/transactions")).toBeNull();
    expect(safeInternalPath("//example.com/transactions")).toBeNull();
    expect(safeInternalPath("/\\example.com")).toBeNull();
    expect(safeInternalPath("/sign-in")).toBeNull();
    expect(safeInternalPath("/sign-in?next=/dashboard")).toBeNull();
    expect(safeInternalPath("/sign-up")).toBeNull();
    expect(safeInternalPath("/verify")).toBeNull();
    expect(safeInternalPath("/forgot-password")).toBeNull();
    expect(safeInternalPath("/reset-password")).toBeNull();
    expect(safeInternalPath("/")).toBeNull();
    expect(safeInternalPath("transactions")).toBeNull();
    expect(safeInternalPath(null)).toBeNull();
    expect(safeInternalPath("/transactions/\u0000")).toBeNull();
  });

  it("recognises protected app screens", () => {
    expect(isProtectedAppPath("/dashboard")).toBe(true);
    expect(isProtectedAppPath("/transactions")).toBe(true);
    expect(isProtectedAppPath("/transactions/mock-txn-groceries")).toBe(true);
    expect(isProtectedAppPath("/accounts/new")).toBe(true);
    expect(isProtectedAppPath("/settings")).toBe(true);
    expect(isProtectedAppPath("/categories")).toBe(true);
    expect(isProtectedAppPath("/sign-in")).toBe(false);
    expect(isProtectedAppPath("/")).toBe(false);
  });
});

describe("session ended recovery", () => {
  beforeEach(() => {
    resetAuthFlow();
  });

  it("remembers the session-ended notice and return path until sign in", () => {
    const prior =
      "/transactions/mock-txn-groceries?occurred_at=2026-11-20T00%3A00%3A00.000Z";

    rememberSessionEnded(prior);

    expect(readSignInReturnPath()).toBe(prior);
    expect(takeSignInNotice()).toEqual(SESSION_ENDED_NOTICE);
    expect(takeSignInNotice()).toBeNull();
    expect(takeSignInReturnPath()).toBe(prior);
    expect(takeSignInReturnPath()).toBeNull();
  });

  it("leaves normal sign-in visits without a session-ended notice or return path", () => {
    expect(takeSignInNotice()).toBeNull();
    expect(readSignInReturnPath()).toBeNull();
    expect(takeSignInReturnPath()).toBeNull();
  });

  it("keeps the notice but drops an unsafe or missing return location", () => {
    rememberSignInNotice({
      title: "Existing notice",
      message: "Existing message",
    });

    rememberSessionEnded("//evil.example/transactions");

    expect(takeSignInNotice()).toEqual(SESSION_ENDED_NOTICE);
    expect(readSignInReturnPath()).toBeNull();
  });

  it("does not loop or refresh again after the expired session clears tokens", async () => {
    const storage = fakeStorage();
    writeSessionTokens(
      new AuthenticatedSession({
        accessToken: "access-old",
        idToken: "id-old",
        refreshToken: "refresh-old",
      }),
      storage,
    );
    const refresh = vi.fn().mockRejectedValue(new Error("invalid refresh"));
    const onExpired = vi.fn(() => {
      rememberSessionEnded("/transactions/mock-txn-groceries");
    });
    const queue = new RefreshQueue({
      refresh,
      onRefreshed: vi.fn(),
      onExpired,
      storage,
    });
    const requestEpoch = getSessionEpoch();

    expect(await queue.refreshForRequest(requestEpoch)).toBe(false);
    expect(onExpired).toHaveBeenCalledTimes(1);
    expect(takeSignInNotice()).toEqual(SESSION_ENDED_NOTICE);
    expect(readSignInReturnPath()).toBe("/transactions/mock-txn-groceries");

    expect(await queue.refreshForRequest(requestEpoch)).toBe(false);
    expect(await queue.refreshForRequest(getSessionEpoch())).toBe(false);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(onExpired).toHaveBeenCalledTimes(1);

    clearSessionTokens(storage);
  });
});
