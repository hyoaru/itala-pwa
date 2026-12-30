import {
  IdentityProviderError,
  IdentityProviderInvalidCredentialsError,
  IdentityProviderPasswordResetRequiredError,
  IdentityProviderUserNotVerifiedError,
} from "@/application/ports/identity-provider";
import { AuthenticatedSession } from "@/domain/entities";
import { describe, expect, it, vi } from "vitest";
import {
  KEEP_SIGNED_IN_STORAGE_KEY,
  describeSignInError,
  readKeepSignedIn,
  submitSignIn,
  validateSignIn,
  writeKeepSignedIn,
} from "./sign-in-view-model";

const session = new AuthenticatedSession({
  accessToken: "access",
  idToken: "id",
  refreshToken: "refresh",
});

describe("sign in validation", () => {
  it("requires email and password in plain words", () => {
    expect(validateSignIn({ email: "", password: "" })).toEqual({
      valid: false,
      errors: {
        email: "Enter your email address.",
        password: "Enter your password.",
      },
    });
  });

  it("rejects an invalid email address", () => {
    expect(validateSignIn({ email: "jiya", password: "secret" })).toEqual({
      valid: false,
      errors: { email: "Enter a valid email address." },
    });
  });

  it("accepts a valid email and trims it", () => {
    expect(
      validateSignIn({ email: "  jiya@example.com ", password: "secret" }),
    ).toEqual({
      valid: true,
      email: "jiya@example.com",
      password: "secret",
    });
  });
});

describe("submitSignIn", () => {
  it("signs in, saves the session, and navigates to Home on success", async () => {
    const signIn = vi.fn().mockResolvedValue(session);
    const setSession = vi.fn();
    const navigate = vi.fn();
    const writeKeepSignedIn = vi.fn();

    const result = await submitSignIn(
      {
        email: "  jiya@example.com ",
        password: "secret",
        keepSignedIn: false,
      },
      { signIn, setSession, navigate, writeKeepSignedIn },
    );

    expect(result).toEqual({ status: "signed-in" });
    expect(signIn).toHaveBeenCalledWith({
      email: "jiya@example.com",
      password: "secret",
    });
    expect(writeKeepSignedIn).toHaveBeenCalledWith(false);
    expect(setSession).toHaveBeenCalledWith(session);
    expect(navigate).toHaveBeenCalledWith("/dashboard");
  });

  it("returns to the remembered prior screen after sign in", async () => {
    const signIn = vi.fn().mockResolvedValue(session);
    const setSession = vi.fn();
    const navigate = vi.fn();
    const consumeReturnPath = vi.fn(
      () =>
        "/transactions/mock-txn-groceries?occurred_at=2026-11-20T00%3A00%3A00.000Z",
    );

    const result = await submitSignIn(
      {
        email: "jiya@example.com",
        password: "secret",
        keepSignedIn: true,
      },
      { signIn, setSession, navigate, consumeReturnPath },
    );

    expect(result).toEqual({ status: "signed-in" });
    expect(consumeReturnPath).toHaveBeenCalledTimes(1);
    expect(setSession).toHaveBeenCalledWith(session);
    expect(navigate).toHaveBeenCalledWith(
      "/transactions/mock-txn-groceries?occurred_at=2026-11-20T00%3A00%3A00.000Z",
    );
  });

  it("falls back to Home when the remembered path is unsafe or empty", async () => {
    const signIn = vi.fn().mockResolvedValue(session);
    const setSession = vi.fn();
    const navigate = vi.fn();

    const result = await submitSignIn(
      { email: "jiya@example.com", password: "secret", keepSignedIn: true },
      {
        signIn,
        setSession,
        navigate,
        consumeReturnPath: () => "https://evil.example/transactions",
      },
    );

    expect(result).toEqual({ status: "signed-in" });
    expect(navigate).toHaveBeenCalledWith("/dashboard");
  });

  it("keeps the return path when sign in fails so a retry can still resume", async () => {
    const consumeReturnPath = vi.fn(() => "/settings");
    const navigate = vi.fn();

    const result = await submitSignIn(
      { email: "jiya@example.com", password: "wrong", keepSignedIn: true },
      {
        signIn: vi
          .fn()
          .mockRejectedValue(
            new IdentityProviderInvalidCredentialsError("jiya@example.com"),
          ),
        setSession: vi.fn(),
        navigate,
        consumeReturnPath,
      },
    );

    expect(result.status).toBe("error");
    expect(consumeReturnPath).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it("does not call the identity provider when fields are invalid", async () => {
    const signIn = vi.fn();
    const setSession = vi.fn();
    const navigate = vi.fn();

    const result = await submitSignIn(
      { email: "", password: "", keepSignedIn: true },
      { signIn, setSession, navigate },
    );

    expect(result).toEqual({
      status: "invalid",
      errors: {
        email: "Enter your email address.",
        password: "Enter your password.",
      },
    });
    expect(signIn).not.toHaveBeenCalled();
    expect(setSession).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it("returns plain-words danger messages for failed sign in", async () => {
    const setSession = vi.fn();
    const navigate = vi.fn();

    const result = await submitSignIn(
      { email: "jiya@example.com", password: "wrong", keepSignedIn: true },
      {
        signIn: vi
          .fn()
          .mockRejectedValue(
            new IdentityProviderInvalidCredentialsError("jiya@example.com"),
          ),
        setSession,
        navigate,
      },
    );

    expect(result).toEqual({
      status: "error",
      message: "That email or password isn't right. Try again.",
    });
    expect(setSession).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it("keeps the existing unverified-email route seam", async () => {
    const setSession = vi.fn();
    const navigate = vi.fn();
    const rememberVerificationEmail = vi.fn();
    const rememberPendingVerification = vi.fn();

    const result = await submitSignIn(
      { email: "jiya@example.com", password: "secret", keepSignedIn: true },
      {
        signIn: vi
          .fn()
          .mockRejectedValue(
            new IdentityProviderUserNotVerifiedError("jiya@example.com"),
          ),
        setSession,
        navigate,
        rememberVerificationEmail,
        rememberPendingVerification,
      },
    );

    expect(result).toEqual({
      status: "verify",
      email: "jiya@example.com",
    });
    expect(rememberVerificationEmail).toHaveBeenCalledWith("jiya@example.com");
    expect(rememberPendingVerification).toHaveBeenCalledWith({
      email: "jiya@example.com",
      password: "secret",
    });
    expect(navigate).toHaveBeenCalledWith("/verify");
    expect(setSession).not.toHaveBeenCalled();
  });

  it("uses plain words for reset-required and unexpected failures", () => {
    expect(
      describeSignInError(
        new IdentityProviderPasswordResetRequiredError("jiya@example.com"),
        "jiya@example.com",
      ),
    ).toEqual({
      kind: "error",
      message:
        "A password reset is needed for this account. Reset it, then sign in again.",
    });

    const unexpected = describeSignInError(
      new IdentityProviderError("Internal server failure"),
      "jiya@example.com",
    );
    expect(unexpected).toEqual({
      kind: "error",
      message: "We couldn't sign you in right now. Try again in a moment.",
    });
    expect(JSON.stringify(unexpected)).not.toContain("Internal server failure");
  });
});

describe("keep signed in preference", () => {
  const fakeStorage = (initial?: string) => {
    const values = new Map<string, string>();
    if (initial !== undefined) {
      values.set(KEEP_SIGNED_IN_STORAGE_KEY, initial);
    }
    return {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => {
        values.set(key, value);
      },
    };
  };

  it("defaults to the existing signed-in persistence", () => {
    expect(readKeepSignedIn(fakeStorage())).toBe(true);
    expect(readKeepSignedIn(undefined)).toBe(true);
  });

  it("reads and writes the local preference", () => {
    const storage = fakeStorage();
    writeKeepSignedIn(false, storage);
    expect(storage.getItem(KEEP_SIGNED_IN_STORAGE_KEY)).toBe("false");
    expect(readKeepSignedIn(storage)).toBe(false);

    writeKeepSignedIn(true, storage);
    expect(storage.getItem(KEEP_SIGNED_IN_STORAGE_KEY)).toBe("true");
    expect(readKeepSignedIn(storage)).toBe(true);
  });

  it("ignores a storage failure without breaking sign in", () => {
    const storage = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };
    expect(readKeepSignedIn(storage)).toBe(true);
    expect(() => writeKeepSignedIn(false, storage)).not.toThrow();
  });
});
