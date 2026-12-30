import {
  IdentityProviderCodeDeliveryFailureError,
  IdentityProviderError,
  IdentityProviderInvalidEmailError,
  IdentityProviderResendLimitError,
  IdentityProviderUserNotFoundError,
} from "@/application/ports/identity-provider";
import type {
  SendPasswordResetRequest,
  SendPasswordResetResponse,
} from "@/application/use-cases";
import { z } from "zod";
import { RESET_PASSWORD_COPY } from "../auth-copy";

export const RESET_PASSWORD_PATH = "/reset-password" as const;

export const resetEmailSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, RESET_PASSWORD_COPY.errors.emailRequired)
    .pipe(z.email(RESET_PASSWORD_COPY.errors.emailInvalid)),
});

export type ResetPasswordFieldErrors = {
  email?: string;
};

export type ResetPasswordValidationResult =
  | { valid: true; email: string }
  | { valid: false; errors: ResetPasswordFieldErrors };

export const validateResetEmail = (input: {
  email: string;
}): ResetPasswordValidationResult => {
  const result = resetEmailSchema.safeParse(input);
  if (result.success) {
    return { valid: true, ...result.data };
  }

  const errors: ResetPasswordFieldErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (field === "email" && !errors.email) errors.email = issue.message;
  }
  return { valid: false, errors };
};

export const describeResetRequestError = (error: unknown): string => {
  if (error instanceof IdentityProviderUserNotFoundError) {
    return RESET_PASSWORD_COPY.errors.userNotFound;
  }
  if (error instanceof IdentityProviderResendLimitError) {
    return RESET_PASSWORD_COPY.errors.limitExceeded;
  }
  if (error instanceof IdentityProviderInvalidEmailError) {
    return RESET_PASSWORD_COPY.errors.emailInvalid;
  }
  if (error instanceof IdentityProviderCodeDeliveryFailureError) {
    return RESET_PASSWORD_COPY.errors.delivery;
  }
  if (error instanceof IdentityProviderError) {
    return RESET_PASSWORD_COPY.errors.unexpected;
  }
  return RESET_PASSWORD_COPY.errors.unexpected;
};

export interface ResetPasswordSubmitDeps {
  sendPasswordReset: (
    request: SendPasswordResetRequest,
  ) => Promise<SendPasswordResetResponse>;
  rememberEmail: (email: string) => void;
  navigateNewPassword: (to: typeof RESET_PASSWORD_PATH) => void;
}

export type ResetPasswordSubmitResult =
  | { status: "invalid"; errors: ResetPasswordFieldErrors }
  | { status: "sent" }
  | { status: "error"; message: string };

export const submitResetRequest = async (
  input: { email: string },
  deps: ResetPasswordSubmitDeps,
): Promise<ResetPasswordSubmitResult> => {
  const validation = validateResetEmail(input);
  if (!validation.valid) {
    return { status: "invalid", errors: validation.errors };
  }

  try {
    await deps.sendPasswordReset({ email: validation.email });
    deps.rememberEmail(validation.email);
    deps.navigateNewPassword(RESET_PASSWORD_PATH);
    return { status: "sent" };
  } catch (error) {
    return { status: "error", message: describeResetRequestError(error) };
  }
};
