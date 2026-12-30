import type { IdentityProvider } from "@/application/ports/identity-provider";
import { AuthenticatedSession } from "@/domain/entities";
import { readEnv } from "@/infrastructure/config/env";
import { resolveTestAuth } from "@/infrastructure/config/test-auth";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  TestAuthConfigurationError,
  TestAuthIdentityProvider,
  withTestAuth,
} from "./implementation";

const realSession = new AuthenticatedSession({
  accessToken: "real-access-token",
  idToken: "real-id-token",
  refreshToken: "real-refresh-token",
});

const createInner = (): IdentityProvider => ({
  signUp: vi.fn().mockResolvedValue(undefined),
  signIn: vi.fn().mockResolvedValue(realSession),
  refresh: vi.fn().mockResolvedValue(realSession),
  revoke: vi.fn().mockResolvedValue(undefined),
  verify: vi.fn().mockResolvedValue(undefined),
  sendVerification: vi.fn().mockResolvedValue(undefined),
  requestPasswordReset: vi.fn().mockResolvedValue(undefined),
  resetPassword: vi.fn().mockResolvedValue(undefined),
});

const testCredentials = {
  email: "qa@example.test",
  password: "dummy-test-password",
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("TestAuthIdentityProvider", () => {
  it("signs in through the real inner provider with test credentials, not user-typed ones", async () => {
    const inner = createInner();
    const provider = new TestAuthIdentityProvider(inner, testCredentials);

    const session = await provider.signIn(
      "typed@example.test",
      "typed-password",
    );

    expect(inner.signIn).toHaveBeenCalledTimes(1);
    expect(inner.signIn).toHaveBeenCalledWith(
      testCredentials.email,
      testCredentials.password,
    );
    expect(inner.signIn).not.toHaveBeenCalledWith(
      "typed@example.test",
      "typed-password",
    );
    expect(session).toBe(realSession);
    expect(session.accessToken).toBe("real-access-token");
    expect(session.idToken).toBe("real-id-token");
    expect(session.refreshToken).toBe("real-refresh-token");
  });

  it("delegates all other identity operations to the inner provider", async () => {
    const inner = createInner();
    const provider = new TestAuthIdentityProvider(inner, testCredentials);

    await provider.signUp("a@example.test", "Ada", "Lovelace", "Secret1!");
    await provider.refresh("refresh-token");
    await provider.revoke("refresh-token");
    await provider.verify("a@example.test", "123456");
    await provider.sendVerification("a@example.test");
    await provider.requestPasswordReset("a@example.test");
    await provider.resetPassword("a@example.test", "123456", "NewSecret1!");

    expect(inner.signUp).toHaveBeenCalledWith(
      "a@example.test",
      "Ada",
      "Lovelace",
      "Secret1!",
    );
    expect(inner.refresh).toHaveBeenCalledWith("refresh-token");
    expect(inner.revoke).toHaveBeenCalledWith("refresh-token");
    expect(inner.verify).toHaveBeenCalledWith("a@example.test", "123456");
    expect(inner.sendVerification).toHaveBeenCalledWith("a@example.test");
    expect(inner.requestPasswordReset).toHaveBeenCalledWith("a@example.test");
    expect(inner.resetPassword).toHaveBeenCalledWith(
      "a@example.test",
      "123456",
      "NewSecret1!",
    );
  });

  it("uses the plain provider when test auth is off", () => {
    const inner = createInner();
    const config = resolveTestAuth(
      readEnv({
        VITE_TEST_AUTH: "false",
        VITE_TEST_AUTH_EMAIL: "qa@example.test",
        VITE_TEST_AUTH_PASSWORD: "dummy-test-password",
      }),
    );

    expect(withTestAuth(inner, config)).toBe(inner);
  });

  it("falls back to the plain provider when test auth is on but credentials are missing", () => {
    const inner = createInner();
    const config = resolveTestAuth(
      readEnv({ VITE_TEST_AUTH: "true", VITE_TEST_AUTH_EMAIL: "" }),
    );

    if (!config.enabled) throw new Error("expected test auth enabled");
    expect(config.configured).toBe(false);
    expect(withTestAuth(inner, config)).toBe(inner);
  });

  it("wraps the real provider only when test auth is enabled and configured", async () => {
    const inner = createInner();
    const config = resolveTestAuth(
      readEnv({
        VITE_TEST_AUTH: "true",
        VITE_TEST_AUTH_EMAIL: "qa@example.test",
        VITE_TEST_AUTH_PASSWORD: "dummy-test-password",
      }),
    );

    const wrapped = withTestAuth(inner, config);
    expect(wrapped).toBeInstanceOf(TestAuthIdentityProvider);

    await wrapped.signIn("typed@example.test", "typed-password");
    expect(inner.signIn).toHaveBeenCalledWith(
      "qa@example.test",
      "dummy-test-password",
    );
  });

  it("throws a clear configuration error instead of faking auth when credentials are missing", async () => {
    const inner = createInner();
    const provider = new TestAuthIdentityProvider(inner, {
      email: "",
      password: "",
    });

    await expect(provider.signIn("a@example.test", "b")).rejects.toSatisfy(
      (error: unknown) =>
        error instanceof TestAuthConfigurationError &&
        error.message.includes("VITE_TEST_AUTH_EMAIL") &&
        error.message.includes("VITE_TEST_AUTH_PASSWORD") &&
        !error.message.includes("dummy-test-password"),
    );
    expect(inner.signIn).not.toHaveBeenCalled();
  });

  it("never logs or prints credentials during sign-in or failures", async () => {
    const consoleSpies = [
      vi.spyOn(console, "log").mockImplementation(() => undefined),
      vi.spyOn(console, "info").mockImplementation(() => undefined),
      vi.spyOn(console, "debug").mockImplementation(() => undefined),
      vi.spyOn(console, "warn").mockImplementation(() => undefined),
      vi.spyOn(console, "error").mockImplementation(() => undefined),
    ];
    const inner = createInner();
    const provider = new TestAuthIdentityProvider(inner, testCredentials);

    await provider.signIn("typed@example.test", "typed-password");
    vi.mocked(inner.signIn).mockRejectedValueOnce(new Error("cognito failed"));
    await expect(
      provider.signIn("typed@example.test", "typed-password"),
    ).rejects.toThrow("cognito failed");

    const outputs = consoleSpies.flatMap((spy) => spy.mock.calls.flat());
    expect(JSON.stringify(outputs)).not.toContain(testCredentials.password);
    expect(JSON.stringify(outputs)).not.toContain("typed-password");
    expect(outputs).toEqual([]);
  });
});
