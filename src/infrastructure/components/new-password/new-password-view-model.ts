import {
  IdentityProviderCodeDeliveryFailureError,
  IdentityProviderError,
  IdentityProviderExpiredCodeError,
  IdentityProviderInvalidCodeError,
  IdentityProviderInvalidPasswordError,
  IdentityProviderResendLimitError,
  IdentityProviderUserNotFoundError,
} from "@/application/ports/identity-provider";
import type {
  ResetPasswordRequest,
  ResetPasswordResponse,
  SendPasswordResetRequest,
  SendPasswordResetResponse,
} from "@/application/use-cases";
import { z } from "zod";
import {
  type AuthNotice,
  NEW_PASSWORD_COPY,
  PASSWORD_RESET_COMPLETE_NOTICE,
} from "../auth-copy";

export const PASSWORD_RESET_CODE_LENGTH = 6;

export const newPasswordFormSchema = z
  .object({
    code: z
      .string()
      .trim()
      .regex(/^\d{6}$/, NEW_PASSWORD_COPY.errors.codeRequired),
    newPassword: z
      .string()
      .min(1, NEW_PASSWORD_COPY.errors.passwordRequired)
      .min(8, NEW_PASSWORD_COPY.errors.passwordRule)
      .regex(/[A-Z]/, NEW_PASSWORD_COPY.errors.passwordRule)
      .regex(/[0-9]/, NEW_PASSWORD_COPY.errors.passwordRule)
      .regex(/[^A-Za-z0-9]/, NEW_PASSWORD_COPY.errors.passwordRule),
    confirmPassword: z
      .string()
      .min(1, NEW_PASSWORD_COPY.errors.confirmRequired),
  })
  .superRefine((value, ctx) => {
    if (
      value.newPassword !== "" &&
      value.confirmPassword !== "" &&
      value.confirmPassword !== value.newPassword
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: NEW_PASSWORD_COPY.errors.passwordMismatch,
      });
    }
  });

export type NewPasswordFieldErrors = {
  code?: string;
  newPassword?: string;
  confirmPassword?: string;
};

export type NewPasswordFormInput = {
  code: string;
  newPassword: string;
  confirmPassword: string;
};

export type NewPasswordValidationResult =
  | ({
      valid: true;
    } & NewPasswordFormInput)
  | { valid: false; errors: NewPasswordFieldErrors };

export const validateNewPassword = (
  input: NewPasswordFormInput,
): NewPasswordValidationResult => {
  const result = newPasswordFormSchema.safeParse(input);
  if (result.success) {
    return { valid: true, ...result.data };
  }

  const errors: NewPasswordFieldErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (field === "code" && !errors.code) errors.code = issue.message;
    if (field === "newPassword" && !errors.newPassword) {
      errors.newPassword = issue.message;
    }
    if (field === "confirmPassword" && !errors.confirmPassword) {
      errors.confirmPassword = issue.message;
    }
  }
  return { valid: false, errors };
};

export const describeResetPasswordError = (error: unknown): string => {
  if (error instanceof IdentityProviderExpiredCodeError) {
    return NEW_PASSWORD_COPY.errors.codeExpired;
  }
  if (error instanceof IdentityProviderInvalidCodeError) {
    return NEW_PASSWORD_COPY.errors.codeIncorrect;
  }
  if (error instanceof IdentityProviderInvalidPasswordError) {
    return NEW_PASSWORD_COPY.errors.invalidPassword;
  }
  if (error instanceof IdentityProviderResendLimitError) {
    return NEW_PASSWORD_COPY.errors.limitExceeded;
  }
  if (error instanceof IdentityProviderUserNotFoundError) {
    return NEW_PASSWORD_COPY.errors.userNotFound;
  }
  if (error instanceof IdentityProviderError) {
    return NEW_PASSWORD_COPY.errors.unexpected;
  }
  return NEW_PASSWORD_COPY.errors.unexpected;
};

export const describeResendResetCodeError = (error: unknown): string => {
  if (error instanceof IdentityProviderResendLimitError) {
    return NEW_PASSWORD_COPY.errors.resendLimit;
  }
  if (error instanceof IdentityProviderUserNotFoundError) {
    return NEW_PASSWORD_COPY.errors.userNotFound;
  }
  if (error instanceof IdentityProviderCodeDeliveryFailureError) {
    return NEW_PASSWORD_COPY.errors.resendDelivery;
  }
  if (error instanceof IdentityProviderError) {
    return NEW_PASSWORD_COPY.errors.resendDelivery;
  }
  return NEW_PASSWORD_COPY.errors.resendDelivery;
};

export interface NewPasswordSubmitDeps {
  resetPassword: (
    request: ResetPasswordRequest,
  ) => Promise<ResetPasswordResponse>;
  clearEmail: () => void;
  navigateSignIn: (notice: AuthNotice) => void;
}

export type NewPasswordSubmitResult =
  | { status: "invalid"; errors: NewPasswordFieldErrors }
  | { status: "reset" }
  | { status: "error"; message: string };

export const submitNewPassword = async (
  input: NewPasswordFormInput & { email: string },
  deps: NewPasswordSubmitDeps,
): Promise<NewPasswordSubmitResult> => {
  const validation = validateNewPassword(input);
  if (!validation.valid) {
    return { status: "invalid", errors: validation.errors };
  }

  try {
    await deps.resetPassword({
      email: input.email,
      code: validation.code,
      newPassword: validation.newPassword,
    });
    deps.clearEmail();
    deps.navigateSignIn(PASSWORD_RESET_COMPLETE_NOTICE);
    return { status: "reset" };
  } catch (error) {
    return { status: "error", message: describeResetPasswordError(error) };
  }
};

export interface ResendNewPasswordCodeDeps {
  sendPasswordReset: (
    request: SendPasswordResetRequest,
  ) => Promise<SendPasswordResetResponse>;
}

export type ResendNewPasswordCodeResult =
  { status: "sent" } | { status: "error"; message: string };

export const resendNewPasswordCode = async (
  email: string,
  deps: ResendNewPasswordCodeDeps,
): Promise<ResendNewPasswordCodeResult> => {
  try {
    await deps.sendPasswordReset({ email });
    return { status: "sent" };
  } catch (error) {
    return { status: "error", message: describeResendResetCodeError(error) };
  }
};
