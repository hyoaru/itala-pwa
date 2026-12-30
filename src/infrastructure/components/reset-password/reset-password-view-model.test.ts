import {
  IdentityProviderCodeDeliveryFailureError,
  IdentityProviderError,
  IdentityProviderInvalidEmailError,
  IdentityProviderResendLimitError,
  IdentityProviderUserNotFoundError,
} from "@/application/ports/identity-provider";
import { describe, expect, it, vi } from "vitest";
import { RESET_PASSWORD_COPY } from "../auth-copy";
import {
  describeResetRequestError,
  RESET_PASSWORD_PATH,
  submitResetRequest,
  validateResetEmail,
} from "./reset-password-view-model";

describe("reset password email validation", () => {
  it("accepts a valid email and trims surrounding whitespace", () => {
    expect(validateResetEmail({ email: "  jiya@example.com " })).toEqual({
      valid: true,
      email: "jiya@example.com",
    });
  });

  it("rejects empty and malformed emails in plain words", () => {
    expect(validateResetEmail({ email: "" })).toEqual({
      valid: false,
      errors: { email: RESET_PASSWORD_COPY.errors.emailRequired },
    });
    expect(validateResetEmail({ email: "not-an-email" })).toEqual({
      valid: false,
      errors: { email: RESET_PASSWORD_COPY.errors.emailInvalid },
    });
  });
});

describe("submitResetRequest", () => {
  it("requests a Cognito code and moves to New password with the email in memory", async () => {
    const sendPasswordReset = vi.fn().mockResolvedValue(undefined);
    const rememberEmail = vi.fn();
    const navigateNewPassword = vi.fn();

    const result = await submitResetRequest(
      { email: "  jiya@example.com " },
      { sendPasswordReset, rememberEmail, navigateNewPassword },
    );

    expect(result).toEqual({ status: "sent" });
    expect(sendPasswordReset).toHaveBeenCalledWith({
      email: "jiya@example.com",
    });
    expect(rememberEmail).toHaveBeenCalledWith("jiya@example.com");
    expect(navigateNewPassword).toHaveBeenCalledWith(RESET_PASSWORD_PATH);
  });

  it("does not request a code when the email is invalid", async () => {
    const sendPasswordReset = vi.fn();
    const rememberEmail = vi.fn();
    const navigateNewPassword = vi.fn();

    const result = await submitResetRequest(
      { email: "" },
      { sendPasswordReset, rememberEmail, navigateNewPassword },
    );

    expect(result).toEqual({
      status: "invalid",
      errors: { email: RESET_PASSWORD_COPY.errors.emailRequired },
    });
    expect(sendPasswordReset).not.toHaveBeenCalled();
    expect(rememberEmail).not.toHaveBeenCalled();
    expect(navigateNewPassword).not.toHaveBeenCalled();
  });

  it("returns plain-words errors when Cognito rejects the request", async () => {
    const result = await submitResetRequest(
      { email: "jiya@example.com" },
      {
        sendPasswordReset: vi
          .fn()
          .mockRejectedValue(
            new IdentityProviderResendLimitError("jiya@example.com"),
          ),
        rememberEmail: vi.fn(),
        navigateNewPassword: vi.fn(),
      },
    );

    expect(result).toEqual({
      status: "error",
      message: RESET_PASSWORD_COPY.errors.limitExceeded,
    });
  });
});

describe("describeResetRequestError", () => {
  it("maps Cognito errors to plain words without leaking raw messages", () => {
    expect(
      describeResetRequestError(
        new IdentityProviderUserNotFoundError("jiya@example.com"),
      ),
    ).toBe(RESET_PASSWORD_COPY.errors.userNotFound);
    expect(
      describeResetRequestError(
        new IdentityProviderResendLimitError("jiya@example.com"),
      ),
    ).toBe(RESET_PASSWORD_COPY.errors.limitExceeded);
    expect(
      describeResetRequestError(
        new IdentityProviderInvalidEmailError("jiya@example.com"),
      ),
    ).toBe(RESET_PASSWORD_COPY.errors.emailInvalid);
    expect(
      describeResetRequestError(
        new IdentityProviderCodeDeliveryFailureError("jiya@example.com"),
      ),
    ).toBe(RESET_PASSWORD_COPY.errors.delivery);

    const unexpected = describeResetRequestError(
      new IdentityProviderError("Internal server failure"),
    );
    expect(unexpected).toBe(RESET_PASSWORD_COPY.errors.unexpected);
    expect(unexpected).not.toContain("Internal server failure");
  });
});
