import { describe, expect, it } from "vitest";
import {
  initialSignInFields,
  resolveTestAuth,
  TEST_AUTH_MISSING_CREDENTIALS_ERROR,
  TEST_AUTH_SIGN_IN_FAILED_ERROR,
} from "./test-auth";

const base = { testAuth: false, testAuthEmail: "", testAuthPassword: "" };

describe("resolveTestAuth", () => {
  it("stays disabled when the flag is off, even with credentials present", () => {
    expect(
      resolveTestAuth({
        testAuth: false,
        testAuthEmail: "qa@example.test",
        testAuthPassword: "dummy-secret",
      }),
    ).toEqual({ enabled: false });
  });

  it("returns trimmed credentials when enabled and configured", () => {
    expect(
      resolveTestAuth({
        testAuth: true,
        testAuthEmail: "  qa@example.test ",
        testAuthPassword: " dummy-secret ",
      }),
    ).toEqual({
      enabled: true,
      configured: true,
      credentials: { email: "qa@example.test", password: "dummy-secret" },
    });
  });

  it("reports a plain configuration error when email or password is missing", () => {
    for (const env of [
      { ...base, testAuth: true },
      { ...base, testAuth: true, testAuthEmail: "qa@example.test" },
      { ...base, testAuth: true, testAuthPassword: "dummy-secret" },
      {
        ...base,
        testAuth: true,
        testAuthEmail: "   ",
        testAuthPassword: "dummy-secret",
      },
    ]) {
      const config = resolveTestAuth(env);
      expect(config).toEqual({
        enabled: true,
        configured: false,
        error: TEST_AUTH_MISSING_CREDENTIALS_ERROR,
      });
      if (config.enabled && !config.configured) {
        expect(config.error).toContain("VITE_TEST_AUTH_EMAIL");
        expect(config.error).toContain("VITE_TEST_AUTH_PASSWORD");
        expect(config.error).toContain("VITE_TEST_AUTH=false");
        expect(config.error).not.toContain("dummy-secret");
      } else {
        throw new Error("expected an unconfigured test-auth state");
      }
    }
  });

  it("keeps error copy free of secret values", () => {
    expect(TEST_AUTH_SIGN_IN_FAILED_ERROR).toContain("VITE_TEST_AUTH_EMAIL");
    expect(TEST_AUTH_SIGN_IN_FAILED_ERROR).toContain("VITE_TEST_AUTH_PASSWORD");
    expect(TEST_AUTH_MISSING_CREDENTIALS_ERROR).not.toMatch(/password=/i);
  });
});

describe("initialSignInFields", () => {
  it("prefills both fields only when test auth is enabled and configured", () => {
    expect(
      initialSignInFields({
        testAuth: true,
        testAuthEmail: " qa@example.test ",
        testAuthPassword: " dummy-secret ",
      }),
    ).toEqual({ email: "qa@example.test", password: "dummy-secret" });

    expect(initialSignInFields(base)).toEqual({ email: "", password: "" });
    expect(
      initialSignInFields({
        testAuth: true,
        testAuthEmail: "qa@example.test",
        testAuthPassword: "",
      }),
    ).toEqual({ email: "", password: "" });
  });
});
