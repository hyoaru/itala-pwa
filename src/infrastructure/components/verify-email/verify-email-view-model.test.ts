import {
  IdentityProviderCodeDeliveryFailureError,
  IdentityProviderError,
  IdentityProviderExpiredCodeError,
  IdentityProviderInvalidCodeError,
  IdentityProviderResendLimitError,
  IdentityProviderUserNotFoundError,
} from "@/application/ports/identity-provider";
import { AuthenticatedSession } from "@/domain/entities";
import { VERIFIED_SIGN_IN_NOTICE, VERIFY_EMAIL_COPY } from "../auth-copy";
import { describe, expect, it, vi } from "vitest";
import {
  describeVerifyError,
  describeResendError,
  resendVerificationCode,
  submitVerification,
  validateVerifyCode,
} from "./verify-email-view-model";

const session = new AuthenticatedSession({
  accessToken: "access",
  idToken: "id",
  refreshToken: "refresh",
});

describe("verify email code validation", () => {
  it("accepts exactly six numeric digits and trims the value", () => {
    expect(validateVerifyCode({ code: " 123456 " })).toEqual({
      valid: true,
      code: "123456",
    });
  });

  it("rejects empty, short, long and non-numeric codes in plain words", () => {
    const errors = { code: "Enter the 6-digit code from your email." };
    expect(validateVerifyCode({ code: "" })).toEqual({ valid: false, errors });
    expect(validateVerifyCode({ code: "12345" })).toEqual({
      valid: false,
      errors,
    });
    expect(validateVerifyCode({ code: "1234567" })).toEqual({
      valid: false,
      errors,
    });
    expect(validateVerifyCode({ code: "12a456" })).toEqual({
      valid: false,
      errors,
    });
  });
});

describe("submitVerification", () => {
  it("verifies, signs in with the in-memory credentials, and lands on Home", async () => {
    const verifyAccount = vi.fn().mockResolvedValue(undefined);
    const signIn = vi.fn().mockResolvedValue(session);
    const setSession = vi.fn();
    const navigateHome = vi.fn();
    const navigateSignIn = vi.fn();
    const clearPending = vi.fn();

    const result = await submitVerification(
      { email: "jiya@example.com", password: "Password1!", code: " 123456 " },
      {
        verifyAccount,
        signIn,
        setSession,
        navigateHome,
        navigateSignIn,
        clearPending,
      },
    );

    expect(result).toEqual({ status: "signed-in" });
    expect(verifyAccount).toHaveBeenCalledWith({
      email: "jiya@example.com",
      code: "123456",
    });
    expect(signIn).toHaveBeenCalledWith({
      email: "jiya@example.com",
      password: "Password1!",
    });
    expect(setSession).toHaveBeenCalledWith(session);
    expect(navigateHome).toHaveBeenCalledTimes(1);
    expect(clearPending).toHaveBeenCalledTimes(1);
    expect(navigateSignIn).not.toHaveBeenCalled();
  });

  it("does not verify or sign in when the code is invalid", async () => {
    const verifyAccount = vi.fn();
    const signIn = vi.fn();
    const setSession = vi.fn();
    const navigateHome = vi.fn();
    const navigateSignIn = vi.fn();
    const clearPending = vi.fn();

    const result = await submitVerification(
      { email: "jiya@example.com", password: "Password1!", code: "12a456" },
      {
        verifyAccount,
        signIn,
        setSession,
        navigateHome,
        navigateSignIn,
        clearPending,
      },
    );

    expect(result).toEqual({
      status: "invalid",
      errors: { code: VERIFY_EMAIL_COPY.codeError },
    });
    expect(verifyAccount).not.toHaveBeenCalled();
    expect(signIn).not.toHaveBeenCalled();
    expect(setSession).not.toHaveBeenCalled();
    expect(navigateHome).not.toHaveBeenCalled();
  });

  it("returns plain-words errors for failed confirmation", async () => {
    const signIn = vi.fn();
    const setSession = vi.fn();
    const navigateHome = vi.fn();
    const navigateSignIn = vi.fn();
    const clearPending = vi.fn();

    const result = await submitVerification(
      { email: "jiya@example.com", password: "Password1!", code: "123456" },
      {
        verifyAccount: vi.fn().mockRejectedValue(
          new IdentityProviderExpiredCodeError({
            cause: new Error("expired"),
          }),
        ),
        signIn,
        setSession,
        navigateHome,
        navigateSignIn,
        clearPending,
      },
    );

    expect(result).toEqual({
      status: "error",
      message: VERIFY_EMAIL_COPY.errors.codeExpired,
    });
    expect(signIn).not.toHaveBeenCalled();
    expect(setSession).not.toHaveBeenCalled();
    expect(clearPending).not.toHaveBeenCalled();
  });

  it("routes to Sign in with a polite notice when sign-in after verification fails", async () => {
    const setSession = vi.fn();
    const navigateHome = vi.fn();
    const navigateSignIn = vi.fn();
    const clearPending = vi.fn();

    const result = await submitVerification(
      { email: "jiya@example.com", password: "Password1!", code: "123456" },
      {
        verifyAccount: vi.fn().mockResolvedValue(undefined),
        signIn: vi.fn().mockRejectedValue(new IdentityProviderError("nope")),
        setSession,
        navigateHome,
        navigateSignIn,
        clearPending,
      },
    );

    expect(result).toEqual({ status: "verified-sign-in-required" });
    expect(setSession).not.toHaveBeenCalled();
    expect(navigateHome).not.toHaveBeenCalled();
    expect(clearPending).toHaveBeenCalledTimes(1);
    expect(navigateSignIn).toHaveBeenCalledWith(VERIFIED_SIGN_IN_NOTICE);
  });

  it("keeps expired, invalid, user-not-found and unexpected codes in plain words", () => {
    expect(describeVerifyError(new IdentityProviderExpiredCodeError())).toBe(
      VERIFY_EMAIL_COPY.errors.codeExpired,
    );
    expect(describeVerifyError(new IdentityProviderInvalidCodeError())).toBe(
      VERIFY_EMAIL_COPY.errors.codeIncorrect,
    );
    expect(
      describeVerifyError(
        new IdentityProviderUserNotFoundError("jiya@example.com"),
      ),
    ).toBe(VERIFY_EMAIL_COPY.errors.userNotFound);

    const unexpected = describeVerifyError(
      new IdentityProviderError("Internal server failure"),
    );
    expect(unexpected).toBe(VERIFY_EMAIL_COPY.errors.unexpected);
    expect(unexpected).not.toContain("Internal server failure");
  });
});

describe("resendVerificationCode", () => {
  it("calls Cognito resend and reports sent", async () => {
    const sendVerification = vi.fn().mockResolvedValue(undefined);

    const result = await resendVerificationCode("jiya@example.com", {
      sendVerification,
    });

    expect(result).toEqual({ status: "sent" });
    expect(sendVerification).toHaveBeenCalledWith({
      email: "jiya@example.com",
    });
  });

  it("uses plain words for the resend limit and delivery errors", async () => {
    expect(
      describeResendError(
        new IdentityProviderResendLimitError("jiya@example.com"),
      ),
    ).toBe(VERIFY_EMAIL_COPY.errors.resendLimit);
    expect(
      describeResendError(
        new IdentityProviderCodeDeliveryFailureError("jiya@example.com"),
      ),
    ).toBe(VERIFY_EMAIL_COPY.errors.resendDelivery);
    expect(
      describeResendError(
        new IdentityProviderUserNotFoundError("jiya@example.com"),
      ),
    ).toBe(VERIFY_EMAIL_COPY.errors.userNotFound);

    const unexpected = describeResendError(
      new IdentityProviderError("Internal server failure"),
    );
    expect(unexpected).toBe(VERIFY_EMAIL_COPY.errors.resendDelivery);
    expect(unexpected).not.toContain("Internal server failure");
  });

  it("returns an error result when Cognito hits the resend limit", async () => {
    const result = await resendVerificationCode("jiya@example.com", {
      sendVerification: vi
        .fn()
        .mockRejectedValue(
          new IdentityProviderResendLimitError("jiya@example.com"),
        ),
    });

    expect(result).toEqual({
      status: "error",
      message:
        "You can send up to 5 new codes an hour. Try again a little later.",
    });
  });
});
