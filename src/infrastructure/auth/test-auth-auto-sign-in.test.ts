import { AuthenticatedSession } from "@/domain/entities";
import {
  resolveTestAuth,
  TEST_AUTH_SIGN_IN_FAILED_ERROR,
} from "@/infrastructure/config/test-auth";
import { describe, expect, it, vi } from "vitest";
import {
  autoSignInWithTestAuth,
  hasAttemptedTestAuthAutoSignIn,
  markTestAuthAutoSignInAttempted,
  TEST_AUTH_AUTO_SIGN_IN_STORAGE_KEY,
  type TestAuthSessionStorage,
} from "./test-auth-auto-sign-in";

const session = new AuthenticatedSession({
  accessToken: "real-access-token",
  idToken: "real-id-token",
  refreshToken: "real-refresh-token",
});

const fakeStorage = (): TestAuthSessionStorage & {
  values: Map<string, string>;
} => {
  const values = new Map<string, string>();
  return {
    values,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
  };
};

const configured = resolveTestAuth({
  testAuth: true,
  testAuthEmail: "qa@example.test",
  testAuthPassword: "dummy-test-password",
});

describe("test-auth auto sign-in", () => {
  it("auto signs in once on initial load when enabled with no session", async () => {
    const storage = fakeStorage();
    const signIn = vi.fn().mockResolvedValue(session);
    const onSession = vi.fn();
    const onError = vi.fn();

    const result = await autoSignInWithTestAuth({
      testAuth: configured,
      hasSession: false,
      storage,
      signIn,
      onSession,
      onError,
    });

    expect(result).toBe("signed-in");
    expect(signIn).toHaveBeenCalledTimes(1);
    expect(signIn).toHaveBeenCalledWith({
      email: "qa@example.test",
      password: "dummy-test-password",
    });
    expect(onSession).toHaveBeenCalledWith(session);
    expect(onSession.mock.calls[0][0]).toBe(session);
    expect(onError).not.toHaveBeenCalled();
    expect(storage.values.get(TEST_AUTH_AUTO_SIGN_IN_STORAGE_KEY)).toBe("true");
  });

  it("does not auto sign in again in the same tab session", async () => {
    const storage = fakeStorage();
    const signIn = vi.fn().mockResolvedValue(session);

    await autoSignInWithTestAuth({
      testAuth: configured,
      hasSession: false,
      storage,
      signIn,
      onSession: vi.fn(),
      onError: vi.fn(),
    });
    const second = await autoSignInWithTestAuth({
      testAuth: configured,
      hasSession: false,
      storage,
      signIn,
      onSession: vi.fn(),
      onError: vi.fn(),
    });

    expect(second).toBe("already-attempted");
    expect(signIn).toHaveBeenCalledTimes(1);
  });

  it("does not auto sign in when the flag is off", async () => {
    const storage = fakeStorage();
    const signIn = vi.fn().mockResolvedValue(session);
    const onError = vi.fn();

    const result = await autoSignInWithTestAuth({
      testAuth: resolveTestAuth({
        testAuth: false,
        testAuthEmail: "qa@example.test",
        testAuthPassword: "dummy-test-password",
      }),
      hasSession: false,
      storage,
      signIn,
      onSession: vi.fn(),
      onError,
    });

    expect(result).toBe("disabled");
    expect(signIn).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
    expect(storage.values.size).toBe(0);
  });

  it("keeps an existing valid session without signing in again", async () => {
    const storage = fakeStorage();
    const signIn = vi.fn().mockResolvedValue(session);

    const result = await autoSignInWithTestAuth({
      testAuth: configured,
      hasSession: true,
      storage,
      signIn,
      onSession: vi.fn(),
      onError: vi.fn(),
    });

    expect(result).toBe("existing-session");
    expect(signIn).not.toHaveBeenCalled();
    expect(storage.values.get(TEST_AUTH_AUTO_SIGN_IN_STORAGE_KEY)).toBe("true");
  });

  it("does not loop after explicit sign-out and refresh in the same tab", async () => {
    const storage = fakeStorage();
    const signIn = vi.fn().mockResolvedValue(session);

    // Initial load already had a real session, so auto sign-in was marked seen.
    await autoSignInWithTestAuth({
      testAuth: configured,
      hasSession: true,
      storage,
      signIn,
      onSession: vi.fn(),
      onError: vi.fn(),
    });

    // Sign out clears session tokens; a refresh retries with no session.
    const afterSignOutRefresh = await autoSignInWithTestAuth({
      testAuth: configured,
      hasSession: false,
      storage,
      signIn,
      onSession: vi.fn(),
      onError: vi.fn(),
    });

    expect(afterSignOutRefresh).toBe("already-attempted");
    expect(signIn).not.toHaveBeenCalled();
    expect(hasAttemptedTestAuthAutoSignIn(storage)).toBe(true);
  });

  it("reports a plain configuration error and never signs in when credentials are missing", async () => {
    const storage = fakeStorage();
    const signIn = vi.fn().mockResolvedValue(session);
    const onError = vi.fn();

    const result = await autoSignInWithTestAuth({
      testAuth: resolveTestAuth({
        testAuth: true,
        testAuthEmail: "qa@example.test",
        testAuthPassword: "",
      }),
      hasSession: false,
      storage,
      signIn,
      onSession: vi.fn(),
      onError,
    });

    expect(result).toBe("configuration-error");
    expect(signIn).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError.mock.calls[0][0]).toContain("VITE_TEST_AUTH_EMAIL");
    expect(onError.mock.calls[0][0]).toContain("VITE_TEST_AUTH_PASSWORD");
  });

  it("reports a generic failure without credentials or provider details", async () => {
    const storage = fakeStorage();
    const onSession = vi.fn();
    const onError = vi.fn();

    const result = await autoSignInWithTestAuth({
      testAuth: configured,
      hasSession: false,
      storage,
      signIn: vi
        .fn()
        .mockRejectedValue(
          new Error("cognito rejected dummy-test-password for qa@example.test"),
        ),
      onSession,
      onError,
    });

    expect(result).toBe("failed");
    expect(onSession).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledWith(TEST_AUTH_SIGN_IN_FAILED_ERROR);
    const message = String(onError.mock.calls[0][0]);
    expect(message).not.toContain("dummy-test-password");
    expect(message).not.toContain("qa@example.test");
    expect(message).not.toContain("cognito rejected");
  });

  it("keeps the guard safe when sessionStorage throws", async () => {
    const brokenStorage: TestAuthSessionStorage = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };
    const signIn = vi.fn().mockResolvedValue(session);

    expect(() => markTestAuthAutoSignInAttempted(brokenStorage)).not.toThrow();
    expect(hasAttemptedTestAuthAutoSignIn(brokenStorage)).toBe(false);

    const result = await autoSignInWithTestAuth({
      testAuth: configured,
      hasSession: false,
      storage: brokenStorage,
      signIn,
      onSession: vi.fn(),
      onError: vi.fn(),
    });
    expect(result).toBe("signed-in");
    expect(signIn).toHaveBeenCalledTimes(1);
  });

  it("never logs credentials during auto sign-in", async () => {
    const consoleSpies = [
      vi.spyOn(console, "log").mockImplementation(() => undefined),
      vi.spyOn(console, "info").mockImplementation(() => undefined),
      vi.spyOn(console, "debug").mockImplementation(() => undefined),
      vi.spyOn(console, "warn").mockImplementation(() => undefined),
      vi.spyOn(console, "error").mockImplementation(() => undefined),
    ];

    await autoSignInWithTestAuth({
      testAuth: configured,
      hasSession: false,
      storage: fakeStorage(),
      signIn: vi.fn().mockResolvedValue(session),
      onSession: vi.fn(),
      onError: vi.fn(),
    });

    const outputs = consoleSpies.flatMap((spy) => spy.mock.calls.flat());
    expect(JSON.stringify(outputs)).not.toContain("dummy-test-password");
    expect(outputs).toEqual([]);
    vi.restoreAllMocks();
  });
});
