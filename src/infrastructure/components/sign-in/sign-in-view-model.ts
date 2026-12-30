import {
  IdentityProviderError,
  IdentityProviderInvalidCredentialsError,
  IdentityProviderPasswordResetRequiredError,
  IdentityProviderUserNotVerifiedError,
} from "@/application/ports/identity-provider";
import type { SignInRequest, SignInResponse } from "@/application/use-cases";
import { safeInternalPath } from "@/infrastructure/auth/return-path";
import { z } from "zod";

export const SIGN_IN_HOME_PATH = "/dashboard" as const;
export const SIGN_IN_VERIFY_PATH = "/verify" as const;
export const KEEP_SIGNED_IN_STORAGE_KEY = "KEEP_SIGNED_IN";

export const signInSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Enter your email address.")
    .pipe(z.email("Enter a valid email address.")),
  password: z.string().min(1, "Enter your password."),
});

export type SignInFieldErrors = {
  email?: string;
  password?: string;
};

export type SignInValidationResult =
  | { valid: true; email: string; password: string }
  | { valid: false; errors: SignInFieldErrors };

export const validateSignIn = (input: {
  email: string;
  password: string;
}): SignInValidationResult => {
  const result = signInSchema.safeParse(input);
  if (result.success) {
    return { valid: true, ...result.data };
  }

  const errors: SignInFieldErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (field === "email" && !errors.email) errors.email = issue.message;
    if (field === "password" && !errors.password) {
      errors.password = issue.message;
    }
  }
  return { valid: false, errors };
};

export type SignInErrorOutcome =
  | { kind: "verify"; message: string; email: string }
  | { kind: "error"; message: string };

export const describeSignInError = (
  error: unknown,
  email: string,
): SignInErrorOutcome => {
  if (error instanceof IdentityProviderInvalidCredentialsError) {
    return {
      kind: "error",
      message: "That email or password isn't right. Try again.",
    };
  }
  if (error instanceof IdentityProviderUserNotVerifiedError) {
    return {
      kind: "verify",
      email,
      message: "This email isn't verified yet. Check your inbox for the code.",
    };
  }
  if (error instanceof IdentityProviderPasswordResetRequiredError) {
    return {
      kind: "error",
      message:
        "A password reset is needed for this account. Reset it, then sign in again.",
    };
  }
  if (error instanceof IdentityProviderError) {
    return {
      kind: "error",
      message: "We couldn't sign you in right now. Try again in a moment.",
    };
  }
  return {
    kind: "error",
    message: "We couldn't sign you in right now. Try again in a moment.",
  };
};

export interface SignInSubmitDeps {
  signIn: (request: SignInRequest) => Promise<SignInResponse>;
  setSession: (session: SignInResponse) => void;
  navigate: (to: string) => void;
  writeKeepSignedIn?: (keepSignedIn: boolean) => void;
  rememberVerificationEmail?: (email: string) => void;
  rememberPendingVerification?: (credentials: {
    email: string;
    password: string;
  }) => void;
  consumeReturnPath?: () => string | null;
}

export type SignInSubmitResult =
  | { status: "invalid"; errors: SignInFieldErrors }
  | { status: "signed-in" }
  | { status: "verify"; email: string }
  | { status: "error"; message: string };

export const submitSignIn = async (
  input: { email: string; password: string; keepSignedIn: boolean },
  deps: SignInSubmitDeps,
): Promise<SignInSubmitResult> => {
  const validation = validateSignIn(input);
  if (!validation.valid) {
    return { status: "invalid", errors: validation.errors };
  }

  deps.writeKeepSignedIn?.(input.keepSignedIn);

  try {
    const session = await deps.signIn({
      email: validation.email,
      password: validation.password,
    });
    const returnPath = safeInternalPath(deps.consumeReturnPath?.());
    deps.setSession(session);
    deps.navigate(returnPath ?? SIGN_IN_HOME_PATH);
    return { status: "signed-in" };
  } catch (error) {
    const outcome = describeSignInError(error, validation.email);
    if (outcome.kind === "verify") {
      deps.rememberVerificationEmail?.(outcome.email);
      deps.rememberPendingVerification?.({
        email: validation.email,
        password: validation.password,
      });
      deps.navigate(SIGN_IN_VERIFY_PATH);
      return { status: "verify", email: outcome.email };
    }
    return { status: "error", message: outcome.message };
  }
};

type PreferenceStorage = Pick<Storage, "getItem" | "setItem">;

const browserStorage = (): PreferenceStorage | undefined => {
  try {
    return typeof localStorage === "undefined" ? undefined : localStorage;
  } catch {
    return undefined;
  }
};

export const readKeepSignedIn = (
  storage: PreferenceStorage | undefined = browserStorage(),
): boolean => {
  try {
    const stored = storage?.getItem(KEEP_SIGNED_IN_STORAGE_KEY);
    if (stored === "false") return false;
    if (stored === "true") return true;
  } catch {
    // Fall through to the existing signed-in persistence default.
  }
  return true;
};

export const writeKeepSignedIn = (
  keepSignedIn: boolean,
  storage: PreferenceStorage | undefined = browserStorage(),
): void => {
  try {
    storage?.setItem(
      KEEP_SIGNED_IN_STORAGE_KEY,
      keepSignedIn ? "true" : "false",
    );
  } catch {
    // The preference is best-effort; sign-in still succeeds without storage.
  }
};

// Shared notice copy for SignInScreen's `notice` slot.
export { SESSION_ENDED_NOTICE, UNVERIFIED_EMAIL_NOTICE } from "../auth-copy";
