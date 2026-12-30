import {
  IdentityProviderCodeDeliveryFailureError,
  IdentityProviderEmailAlreadyExistsError,
  IdentityProviderError,
  IdentityProviderInvalidEmailError,
  IdentityProviderInvalidPasswordError,
} from "@/application/ports/identity-provider";
import type { SignUpRequest, SignUpResponse } from "@/application/use-cases";
import { z } from "zod";
import { CREATE_ACCOUNT_COPY } from "../auth-copy";

export const SIGN_UP_VERIFY_PATH = "/verify" as const;

const createAccountCopy = CREATE_ACCOUNT_COPY;

const passwordRuleMessage = createAccountCopy.errors.passwordRule;

export const signUpSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, createAccountCopy.errors.emailRequired)
    .pipe(z.email(createAccountCopy.errors.emailInvalid)),
  firstName: z
    .string()
    .trim()
    .min(1, createAccountCopy.errors.firstNameRequired)
    .max(50, createAccountCopy.errors.firstNameTooLong),
  lastName: z
    .string()
    .trim()
    .min(1, createAccountCopy.errors.lastNameRequired)
    .max(100, createAccountCopy.errors.lastNameTooLong),
  password: z
    .string()
    .min(1, createAccountCopy.errors.passwordRequired)
    .min(8, passwordRuleMessage)
    .regex(/[A-Z]/, passwordRuleMessage)
    .regex(/[0-9]/, passwordRuleMessage)
    .regex(/[^A-Za-z0-9]/, passwordRuleMessage),
});

export type SignUpFieldErrors = {
  email?: string;
  firstName?: string;
  lastName?: string;
  password?: string;
};

export type SignUpFormInput = {
  email: string;
  firstName: string;
  lastName: string;
  password: string;
};

export type SignUpValidationResult =
  | ({ valid: true } & SignUpFormInput)
  | { valid: false; errors: SignUpFieldErrors };

export const validateSignUp = (
  input: SignUpFormInput,
): SignUpValidationResult => {
  const result = signUpSchema.safeParse(input);
  if (result.success) {
    return { valid: true, ...result.data };
  }

  const errors: SignUpFieldErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (field === "email" && !errors.email) errors.email = issue.message;
    if (field === "firstName" && !errors.firstName) {
      errors.firstName = issue.message;
    }
    if (field === "lastName" && !errors.lastName) {
      errors.lastName = issue.message;
    }
    if (field === "password" && !errors.password) {
      errors.password = issue.message;
    }
  }
  return { valid: false, errors };
};

export const describeSignUpError = (error: unknown): string => {
  if (error instanceof IdentityProviderEmailAlreadyExistsError) {
    return createAccountCopy.errors.emailExists;
  }
  if (error instanceof IdentityProviderInvalidEmailError) {
    return createAccountCopy.errors.emailInvalid;
  }
  if (error instanceof IdentityProviderInvalidPasswordError) {
    return createAccountCopy.errors.passwordRule;
  }
  if (error instanceof IdentityProviderCodeDeliveryFailureError) {
    return createAccountCopy.errors.codeDelivery;
  }
  if (error instanceof IdentityProviderError) {
    return createAccountCopy.errors.unexpected;
  }
  return createAccountCopy.errors.unexpected;
};

export interface SignUpSubmitDeps {
  signUp: (request: SignUpRequest) => Promise<SignUpResponse>;
  rememberCredentials: (credentials: {
    email: string;
    password: string;
  }) => void;
  navigate: (to: typeof SIGN_UP_VERIFY_PATH) => void;
}

export type SignUpSubmitResult =
  | { status: "invalid"; errors: SignUpFieldErrors }
  | { status: "verifying" }
  | { status: "error"; message: string };

export const submitSignUp = async (
  input: SignUpFormInput,
  deps: SignUpSubmitDeps,
): Promise<SignUpSubmitResult> => {
  const validation = validateSignUp(input);
  if (!validation.valid) {
    return { status: "invalid", errors: validation.errors };
  }

  try {
    await deps.signUp({
      email: validation.email,
      firstName: validation.firstName,
      lastName: validation.lastName,
      password: validation.password,
    });
    deps.rememberCredentials({
      email: validation.email,
      password: validation.password,
    });
    deps.navigate(SIGN_UP_VERIFY_PATH);
    return { status: "verifying" };
  } catch (error) {
    return { status: "error", message: describeSignUpError(error) };
  }
};
