/// <reference types="node" />
import { readFileSync } from "node:fs";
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
      testAuth: false,
      testAuthEmail: "",
      testAuthPassword: "",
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

  it("defaults test auth off with empty credentials", () => {
    const env = readEnv({});

    expect(env.testAuth).toBe(false);
    expect(env.testAuthEmail).toBe("");
    expect(env.testAuthPassword).toBe("");
  });

  it("enables test auth only for the exact true flag and trims credentials", () => {
    expect(readEnv({ VITE_TEST_AUTH: "false" }).testAuth).toBe(false);
    expect(readEnv({ VITE_TEST_AUTH: "1" }).testAuth).toBe(false);
    expect(readEnv({ VITE_TEST_AUTH: "TRUE" }).testAuth).toBe(false);
    expect(readEnv({ VITE_TEST_AUTH: "true" }).testAuth).toBe(true);
    expect(readEnv({ VITE_TEST_AUTH: " true " }).testAuth).toBe(true);

    const env = readEnv({
      VITE_TEST_AUTH: "true",
      VITE_TEST_AUTH_EMAIL: "  qa@example.test  ",
      VITE_TEST_AUTH_PASSWORD: "  dummy-pass  ",
    });
    expect(env.testAuthEmail).toBe("qa@example.test");
    expect(env.testAuthPassword).toBe("dummy-pass");
  });

  it("documents only placeholders for test-auth in .env.example", () => {
    const example = readFileSync(
      new URL("../../../.env.example", import.meta.url),
      "utf8",
    );

    expect(example).toContain("VITE_TEST_AUTH=false");
    expect(example).toMatch(/^VITE_TEST_AUTH_EMAIL=\s*$/m);
    expect(example).toMatch(/^VITE_TEST_AUTH_PASSWORD=\s*$/m);
    expect(example).toContain("Never enable in production");
    expect(example).toContain("never commit secrets");
  });
});
