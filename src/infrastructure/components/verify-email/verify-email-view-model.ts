import {
  IdentityProviderCodeDeliveryFailureError,
  IdentityProviderError,
  IdentityProviderExpiredCodeError,
  IdentityProviderInvalidCodeError,
  IdentityProviderResendLimitError,
  IdentityProviderUserNotFoundError,
} from "@/application/ports/identity-provider";
import type {
  SendAccountVerificationRequest,
  SendAccountVerificationResponse,
  SignInRequest,
  SignInResponse,
  VerifyAccountRequest,
  VerifyAccountResponse,
} from "@/application/use-cases";
import { z } from "zod";
import {
  type AuthNotice,
  VERIFIED_SIGN_IN_NOTICE,
  VERIFY_EMAIL_COPY,
} from "../auth-copy";

export const VERIFICATION_CODE_LENGTH = 6;

export const verificationCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, VERIFY_EMAIL_COPY.codeError);

export type VerifyFieldErrors = {
  code?: string;
};

export type VerifyValidationResult =
  { valid: true; code: string } | { valid: false; errors: VerifyFieldErrors };

export const validateVerifyCode = (input: {
  code: string;
}): VerifyValidationResult => {
  const result = verificationCodeSchema.safeParse(input.code);
  if (result.success) {
    return { valid: true, code: result.data };
  }
  return {
    valid: false,
    errors: { code: VERIFY_EMAIL_COPY.codeError },
  };
};

export const describeResendError = (error: unknown): string => {
  if (error instanceof IdentityProviderResendLimitError) {
    return VERIFY_EMAIL_COPY.errors.resendLimit;
  }
  if (error instanceof IdentityProviderCodeDeliveryFailureError) {
    return VERIFY_EMAIL_COPY.errors.resendDelivery;
  }
  if (error instanceof IdentityProviderUserNotFoundError) {
    return VERIFY_EMAIL_COPY.errors.userNotFound;
  }
  if (error instanceof IdentityProviderError) {
    return VERIFY_EMAIL_COPY.errors.resendDelivery;
  }
  return VERIFY_EMAIL_COPY.errors.resendDelivery;
};

export const describeVerifyError = (error: unknown): string => {
  if (error instanceof IdentityProviderExpiredCodeError) {
    return VERIFY_EMAIL_COPY.errors.codeExpired;
  }
  if (error instanceof IdentityProviderInvalidCodeError) {
    return VERIFY_EMAIL_COPY.errors.codeIncorrect;
  }
  if (error instanceof IdentityProviderUserNotFoundError) {
    return VERIFY_EMAIL_COPY.errors.userNotFound;
  }
  if (error instanceof IdentityProviderError) {
    return VERIFY_EMAIL_COPY.errors.unexpected;
  }
  return VERIFY_EMAIL_COPY.errors.unexpected;
};

export interface VerifyEmailSubmitDeps {
  verifyAccount: (
    request: VerifyAccountRequest,
  ) => Promise<VerifyAccountResponse>;
  signIn: (request: SignInRequest) => Promise<SignInResponse>;
  setSession: (session: SignInResponse) => void;
  navigateHome: () => void;
  navigateSignIn: (notice: AuthNotice) => void;
  clearPending: () => void;
}

export type VerifyEmailSubmitResult =
  | { status: "invalid"; errors: VerifyFieldErrors }
  | { status: "signed-in" }
  | { status: "verified-sign-in-required" }
  | { status: "error"; message: string };

export const submitVerification = async (
  input: { email: string; password: string; code: string },
  deps: VerifyEmailSubmitDeps,
): Promise<VerifyEmailSubmitResult> => {
  const validation = validateVerifyCode({ code: input.code });
  if (!validation.valid) {
    return { status: "invalid", errors: validation.errors };
  }

  try {
    await deps.verifyAccount({ email: input.email, code: validation.code });
  } catch (error) {
    return { status: "error", message: describeVerifyError(error) };
  }

  try {
    const session = await deps.signIn({
      email: input.email,
      password: input.password,
    });
    deps.clearPending();
    deps.setSession(session);
    deps.navigateHome();
    return { status: "signed-in" };
  } catch {
    deps.clearPending();
    deps.navigateSignIn(VERIFIED_SIGN_IN_NOTICE);
    return { status: "verified-sign-in-required" };
  }
};

export interface ResendVerificationDeps {
  sendVerification: (
    request: SendAccountVerificationRequest,
  ) => Promise<SendAccountVerificationResponse>;
}

export type ResendVerificationResult =
  { status: "sent" } | { status: "error"; message: string };

export const resendVerificationCode = async (
  email: string,
  deps: ResendVerificationDeps,
): Promise<ResendVerificationResult> => {
  try {
    await deps.sendVerification({ email });
    return { status: "sent" };
  } catch (error) {
    return { status: "error", message: describeResendError(error) };
  }
};
