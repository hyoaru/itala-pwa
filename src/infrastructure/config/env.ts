export interface AppEnv {
  version: string;
  awsRegion: string;
  awsUserPoolClientId: string;
  apiBaseUrl: string;
  mockEnabled: boolean;
  mockEmpty: boolean;
  testAuth: boolean;
  testAuthEmail: string;
  testAuthPassword: string;
}

type EnvSource = Record<string, unknown>;

const readString = (env: EnvSource, key: string): string => {
  const value = env[key];
  return typeof value === "string" ? value.trim() : "";
};

const readFlag = (env: EnvSource, key: string): boolean =>
  readString(env, key) === "true";

// Centralized Vite env access. The mock switch is opt-in: only the exact
// string "true" enables mock adapters; every other value (including
// VITE_MOCK_ENABLED=false and unset) uses real Cognito + HTTP adapters.
export const readEnv = (env: EnvSource = import.meta.env): AppEnv => ({
  version: readString(env, "VITE_VERSION"),
  awsRegion: readString(env, "VITE_AWS_REGION"),
  awsUserPoolClientId: readString(env, "VITE_AWS_USER_POOL_CLIENT_ID"),
  apiBaseUrl: readString(env, "VITE_API_BASE_URL"),
  mockEnabled: readFlag(env, "VITE_MOCK_ENABLED"),
  mockEmpty: readFlag(env, "VITE_MOCK_EMPTY"),
  testAuth: readFlag(env, "VITE_TEST_AUTH"),
  testAuthEmail: readString(env, "VITE_TEST_AUTH_EMAIL"),
  testAuthPassword: readString(env, "VITE_TEST_AUTH_PASSWORD"),
});

export const appEnv = readEnv();
