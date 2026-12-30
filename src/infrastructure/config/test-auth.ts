import type { AppEnv } from "./env";

export type TestAuthCredentials = {
  email: string;
  password: string;
};

export type TestAuthConfig =
  | { enabled: false }
  | { enabled: true; configured: true; credentials: TestAuthCredentials }
  | { enabled: true; configured: false; error: string };

export const TEST_AUTH_MISSING_CREDENTIALS_ERROR =
  "Test auth is on, but VITE_TEST_AUTH_EMAIL or VITE_TEST_AUTH_PASSWORD is missing. Add both to .env.local and restart, or set VITE_TEST_AUTH=false.";

export const TEST_AUTH_SIGN_IN_FAILED_ERROR =
  "Test auth couldn't sign in with the saved test account. Check VITE_TEST_AUTH_EMAIL and VITE_TEST_AUTH_PASSWORD in .env.local, or set VITE_TEST_AUTH=false.";

export const resolveTestAuth = (
  env: Pick<AppEnv, "testAuth" | "testAuthEmail" | "testAuthPassword">,
): TestAuthConfig => {
  if (!env.testAuth) return { enabled: false };

  const email = env.testAuthEmail.trim();
  const password = env.testAuthPassword.trim();
  if (!email || !password) {
    return {
      enabled: true,
      configured: false,
      error: TEST_AUTH_MISSING_CREDENTIALS_ERROR,
    };
  }

  return {
    enabled: true,
    configured: true,
    credentials: { email, password },
  };
};

export const initialSignInFields = (
  env: Pick<AppEnv, "testAuth" | "testAuthEmail" | "testAuthPassword">,
): { email: string; password: string } => {
  const config = resolveTestAuth(env);
  if (!config.enabled || !config.configured) {
    return { email: "", password: "" };
  }
  return {
    email: config.credentials.email,
    password: config.credentials.password,
  };
};
