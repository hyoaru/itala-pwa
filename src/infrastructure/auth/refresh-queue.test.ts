import { AuthenticatedSession } from "@/domain/entities";
import { describe, expect, it, vi } from "vitest";
import { RefreshQueue } from "./refresh-queue";
import {
  clearSessionTokens,
  getSessionEpoch,
  readAccessToken,
  readSessionTokens,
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

const session = (suffix: string) =>
  new AuthenticatedSession({
    accessToken: `access-${suffix}`,
    idToken: `id-${suffix}`,
    refreshToken: `refresh-${suffix}`,
  });

const deferred = <T>() => {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

describe("RefreshQueue", () => {
  it("refreshes once, stores the new tokens and notifies listeners", async () => {
    const storage = fakeStorage();
    writeSessionTokens(session("old"), storage);
    const onRefreshed = vi.fn();
    const refresh = vi.fn().mockResolvedValue(session("new"));
    const queue = new RefreshQueue({
      refresh,
      onRefreshed,
      onExpired: vi.fn(),
      storage,
    });

    const result = await queue.refreshForRequest(getSessionEpoch());

    expect(result).toBe(true);
    expect(refresh).toHaveBeenCalledWith("refresh-old");
    expect(readAccessToken(storage)).toBe("access-new");
    expect(onRefreshed).toHaveBeenCalledWith(session("new"));
  });

  it("ignores and never retries a refresh that finishes after sign out", async () => {
    const storage = fakeStorage();
    writeSessionTokens(session("old"), storage);
    const pending = deferred<AuthenticatedSession>();
    const onRefreshed = vi.fn();
    const onExpired = vi.fn();
    const refresh = vi.fn(() => pending.promise);
    const queue = new RefreshQueue({
      refresh,
      onRefreshed,
      onExpired,
      storage,
    });
    const requestEpoch = getSessionEpoch();

    const result = queue.refreshForRequest(requestEpoch);
    clearSessionTokens(storage);
    pending.resolve(session("new"));

    expect(await result).toBe(false);
    expect(readAccessToken(storage)).toBeNull();
    expect(readSessionTokens(storage).refreshToken).toBeNull();
    expect(onRefreshed).not.toHaveBeenCalled();
    expect(onExpired).not.toHaveBeenCalled();

    expect(await queue.refreshForRequest(requestEpoch)).toBe(false);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("clears tokens and emits expired when a refresh fails", async () => {
    const storage = fakeStorage();
    writeSessionTokens(session("old"), storage);
    const onExpired = vi.fn();
    const queue = new RefreshQueue({
      refresh: vi.fn().mockRejectedValue(new Error("invalid refresh token")),
      onRefreshed: vi.fn(),
      onExpired,
      storage,
    });

    expect(await queue.refreshForRequest(getSessionEpoch())).toBe(false);
    expect(readSessionTokens(storage)).toEqual({
      accessToken: null,
      idToken: null,
      refreshToken: null,
    });
    expect(onExpired).toHaveBeenCalledTimes(1);
  });

  it("does not refresh when the refresh token is gone", async () => {
    const storage = fakeStorage();
    const refresh = vi.fn();
    const queue = new RefreshQueue({
      refresh,
      onRefreshed: vi.fn(),
      onExpired: vi.fn(),
      storage,
    });

    expect(await queue.refreshForRequest(getSessionEpoch())).toBe(false);
    expect(refresh).not.toHaveBeenCalled();
  });
});
