import type { AuthenticatedSession } from "@/domain/entities";
import {
  TEST_AUTH_SIGN_IN_FAILED_ERROR,
  type TestAuthConfig,
  type TestAuthCredentials,
} from "@/infrastructure/config/test-auth";

export const TEST_AUTH_AUTO_SIGN_IN_STORAGE_KEY =
  "TEST_AUTH_AUTO_SIGN_IN_ATTEMPTED";

export type TestAuthSessionStorage = Pick<Storage, "getItem" | "setItem">;

const browserSessionStorage = (): TestAuthSessionStorage | undefined => {
  try {
    return typeof sessionStorage === "undefined" ? undefined : sessionStorage;
  } catch {
    return undefined;
  }
};

export const hasAttemptedTestAuthAutoSignIn = (
  storage: TestAuthSessionStorage | undefined = browserSessionStorage(),
): boolean => {
  try {
    return storage?.getItem(TEST_AUTH_AUTO_SIGN_IN_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
};

export const markTestAuthAutoSignInAttempted = (
  storage: TestAuthSessionStorage | undefined = browserSessionStorage(),
): void => {
  try {
    storage?.setItem(TEST_AUTH_AUTO_SIGN_IN_STORAGE_KEY, "true");
  } catch {
    // The once-per-tab guard is best-effort; sign-in still works without it.
  }
};

export type TestAuthAutoSignInResult =
  | "disabled"
  | "existing-session"
  | "configuration-error"
  | "already-attempted"
  | "signed-in"
  | "failed";

export interface TestAuthAutoSignInDependencies {
  testAuth: TestAuthConfig;
  hasSession: boolean;
  storage?: TestAuthSessionStorage;
  signIn: (credentials: TestAuthCredentials) => Promise<AuthenticatedSession>;
  onSession: (session: AuthenticatedSession) => void;
  onError: (message: string) => void;
}

// Auto signs in once per browser tab session when test auth is on. The
// sessionStorage marker is written before the real Cognito call and also when
// a valid session already exists, so a refresh after an explicit Sign out
// stays signed out with the prefilled Sign in form instead of looping.
export const autoSignInWithTestAuth = async ({
  testAuth,
  hasSession,
  storage = browserSessionStorage(),
  signIn,
  onSession,
  onError,
}: TestAuthAutoSignInDependencies): Promise<TestAuthAutoSignInResult> => {
  if (!testAuth.enabled) return "disabled";

  if (hasSession) {
    if (testAuth.configured) markTestAuthAutoSignInAttempted(storage);
    return "existing-session";
  }

  if (!testAuth.configured) {
    onError(testAuth.error);
    return "configuration-error";
  }

  if (hasAttemptedTestAuthAutoSignIn(storage)) return "already-attempted";

  markTestAuthAutoSignInAttempted(storage);

  try {
    const session = await signIn(testAuth.credentials);
    onSession(session);
    return "signed-in";
  } catch {
    onError(TEST_AUTH_SIGN_IN_FAILED_ERROR);
    return "failed";
  }
};
