import { describe, expect, it } from "vitest";
import { readEnv } from "./env";

describe("app env config", () => {
  it("reads the real HTTP/Cognito configuration values", () => {
    const env = readEnv({
      VITE_VERSION: "1.2.3",
      VITE_AWS_REGION: " ap-southeast-1 ",
      VITE_AWS_USER_POOL_CLIENT_ID: "client-123",
      VITE_API_BASE_URL: "https://api.example.test",
      VITE_MOCK_ENABLED: "false",
      VITE_MOCK_EMPTY: "false",
    });

    expect(env).toEqual({
      version: "1.2.3",
      awsRegion: "ap-southeast-1",
      awsUserPoolClientId: "client-123",
      apiBaseUrl: "https://api.example.test",
      mockEnabled: false,
      mockEmpty: false,
    });
  });

  it("keeps mock adapters opt-in and leaves the HTTP path clean by default", () => {
    expect(readEnv({}).mockEnabled).toBe(false);
    expect(readEnv({}).mockEmpty).toBe(false);
    expect(readEnv({ VITE_MOCK_ENABLED: "false" }).mockEnabled).toBe(false);
    expect(readEnv({ VITE_MOCK_ENABLED: "1" }).mockEnabled).toBe(false);
    expect(readEnv({ VITE_MOCK_ENABLED: "true" }).mockEnabled).toBe(true);
    expect(readEnv({ VITE_MOCK_EMPTY: "true" }).mockEmpty).toBe(true);
  });

  it("trims flag strings before matching true", () => {
    expect(readEnv({ VITE_MOCK_ENABLED: " true " }).mockEnabled).toBe(true);
    expect(readEnv({ VITE_MOCK_ENABLED: " TRUE " }).mockEnabled).toBe(false);
  });
});
