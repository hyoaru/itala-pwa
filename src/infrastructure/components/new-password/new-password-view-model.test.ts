import {
  IdentityProviderCodeDeliveryFailureError,
  IdentityProviderError,
  IdentityProviderExpiredCodeError,
  IdentityProviderInvalidCodeError,
  IdentityProviderInvalidPasswordError,
  IdentityProviderResendLimitError,
  IdentityProviderUserNotFoundError,
} from "@/application/ports/identity-provider";
import { describe, expect, it, vi } from "vitest";
import {
  NEW_PASSWORD_COPY,
  PASSWORD_RESET_COMPLETE_NOTICE,
} from "../auth-copy";
import {
  describeResetPasswordError,
  describeResendResetCodeError,
  resendNewPasswordCode,
  submitNewPassword,
  validateNewPassword,
} from "./new-password-view-model";

const validInput = {
  code: "123456",
  newPassword: "Password1!",
  confirmPassword: "Password1!",
};

describe("new password validation", () => {
  it("accepts a six-digit code and matching strong password", () => {
    expect(
      validateNewPassword({
        ...validInput,
        code: " 123456 ",
      }),
    ).toEqual({
      valid: true,
      ...validInput,
    });
  });

  it("rejects empty, short, long and non-numeric codes in plain words", () => {
    const errors = { code: NEW_PASSWORD_COPY.errors.codeRequired };
    for (const code of ["", "12345", "1234567", "12a456"]) {
      expect(validateNewPassword({ ...validInput, code })).toEqual({
        valid: false,
        errors,
      });
    }
  });

  it("enforces the 8+ capital, number and symbol password rule", () => {
    expect(
      validateNewPassword({
        ...validInput,
        newPassword: "",
        confirmPassword: "",
      }),
    ).toEqual({
      valid: false,
      errors: {
        newPassword: NEW_PASSWORD_COPY.errors.passwordRequired,
        confirmPassword: NEW_PASSWORD_COPY.errors.confirmRequired,
      },
    });

    for (const newPassword of [
      "Short1!",
      "password1!",
      "Password!",
      "Password1",
    ]) {
      expect(
        validateNewPassword({
          ...validInput,
          newPassword,
          confirmPassword: newPassword,
        }),
      ).toEqual({
        valid: false,
        errors: { newPassword: NEW_PASSWORD_COPY.errors.passwordRule },
      });
    }
  });

  it("requires the confirmation to match in plain words", () => {
    expect(
      validateNewPassword({
        ...validInput,
        confirmPassword: "Different1!",
      }),
    ).toEqual({
      valid: false,
      errors: { confirmPassword: NEW_PASSWORD_COPY.errors.passwordMismatch },
    });

    expect(validateNewPassword({ ...validInput, confirmPassword: "" })).toEqual(
      {
        valid: false,
        errors: { confirmPassword: NEW_PASSWORD_COPY.errors.confirmRequired },
      },
    );
  });
});

describe("submitNewPassword", () => {
  it("confirms the Cognito reset, clears the email, and returns to Sign in with a notice", async () => {
    const resetPassword = vi.fn().mockResolvedValue(undefined);
    const clearEmail = vi.fn();
    const navigateSignIn = vi.fn();

    const result = await submitNewPassword(
      { email: "jiya@example.com", ...validInput, code: " 123456 " },
      { resetPassword, clearEmail, navigateSignIn },
    );

    expect(result).toEqual({ status: "reset" });
    expect(resetPassword).toHaveBeenCalledWith({
      email: "jiya@example.com",
      code: "123456",
      newPassword: "Password1!",
    });
    expect(clearEmail).toHaveBeenCalledTimes(1);
    expect(navigateSignIn).toHaveBeenCalledWith(PASSWORD_RESET_COMPLETE_NOTICE);
  });

  it("does not call Cognito when validation fails", async () => {
    const resetPassword = vi.fn();
    const clearEmail = vi.fn();
    const navigateSignIn = vi.fn();

    const result = await submitNewPassword(
      {
        email: "jiya@example.com",
        ...validInput,
        confirmPassword: "Different1!",
      },
      { resetPassword, clearEmail, navigateSignIn },
    );

    expect(result).toEqual({
      status: "invalid",
      errors: { confirmPassword: NEW_PASSWORD_COPY.errors.passwordMismatch },
    });
    expect(resetPassword).not.toHaveBeenCalled();
    expect(clearEmail).not.toHaveBeenCalled();
    expect(navigateSignIn).not.toHaveBeenCalled();
  });

  it("returns plain-words errors when ConfirmForgotPassword fails", async () => {
    for (const [error, message] of [
      [
        new IdentityProviderExpiredCodeError(),
        NEW_PASSWORD_COPY.errors.codeExpired,
      ],
      [
        new IdentityProviderInvalidCodeError(),
        NEW_PASSWORD_COPY.errors.codeIncorrect,
      ],
      [
        new IdentityProviderInvalidPasswordError(),
        NEW_PASSWORD_COPY.errors.invalidPassword,
      ],
      [
        new IdentityProviderResendLimitError("jiya@example.com"),
        NEW_PASSWORD_COPY.errors.limitExceeded,
      ],
      [
        new IdentityProviderUserNotFoundError("jiya@example.com"),
        NEW_PASSWORD_COPY.errors.userNotFound,
      ],
      [
        new IdentityProviderError("Internal server failure"),
        NEW_PASSWORD_COPY.errors.unexpected,
      ],
    ] as const) {
      const result = await submitNewPassword(
        { email: "jiya@example.com", ...validInput },
        {
          resetPassword: vi.fn().mockRejectedValue(error),
          clearEmail: vi.fn(),
          navigateSignIn: vi.fn(),
        },
      );
      expect(result).toEqual({ status: "error", message });
      expect(message).not.toContain("Internal server failure");
    }
  });
});

describe("resendNewPasswordCode", () => {
  it("re-requests ForgotPassword and reports sent", async () => {
    const sendPasswordReset = vi.fn().mockResolvedValue(undefined);

    const result = await resendNewPasswordCode("jiya@example.com", {
      sendPasswordReset,
    });

    expect(result).toEqual({ status: "sent" });
    expect(sendPasswordReset).toHaveBeenCalledWith({
      email: "jiya@example.com",
    });
  });

  it("maps resend failures to plain words", async () => {
    expect(
      describeResendResetCodeError(
        new IdentityProviderResendLimitError("jiya@example.com"),
      ),
    ).toBe(NEW_PASSWORD_COPY.errors.resendLimit);
    expect(
      describeResendResetCodeError(
        new IdentityProviderCodeDeliveryFailureError("jiya@example.com"),
      ),
    ).toBe(NEW_PASSWORD_COPY.errors.resendDelivery);
    expect(
      describeResendResetCodeError(
        new IdentityProviderUserNotFoundError("jiya@example.com"),
      ),
    ).toBe(NEW_PASSWORD_COPY.errors.userNotFound);
    expect(
      describeResendResetCodeError(
        new IdentityProviderError("Internal server failure"),
      ),
    ).toBe(NEW_PASSWORD_COPY.errors.resendDelivery);

    const result = await resendNewPasswordCode("jiya@example.com", {
      sendPasswordReset: vi
        .fn()
        .mockRejectedValue(
          new IdentityProviderResendLimitError("jiya@example.com"),
        ),
    });
    expect(result).toEqual({
      status: "error",
      message: NEW_PASSWORD_COPY.errors.resendLimit,
    });
  });

  it("keeps error descriptions mapped from the identity provider port", () => {
    expect(
      describeResetPasswordError(new IdentityProviderExpiredCodeError()),
    ).toBe(NEW_PASSWORD_COPY.errors.codeExpired);
    expect(
      describeResetPasswordError(new IdentityProviderInvalidCodeError()),
    ).toBe(NEW_PASSWORD_COPY.errors.codeIncorrect);
  });
});
