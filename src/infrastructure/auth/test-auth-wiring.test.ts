/// <reference types="node" />
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (relativePath: string) =>
  readFileSync(new URL(relativePath, import.meta.url), "utf8");

describe("test-auth wiring", () => {
  it("wraps only the real Cognito provider and leaves mock mode untouched", () => {
    const container = read("../container.ts");

    expect(container).toContain("resolveTestAuth(appEnv)");
    expect(container).toContain("withTestAuth(");
    expect(container).toContain("new CognitoIdentityProvider(");
    expect(container).toContain(
      "? new DecoratedIdentityProvider(new MockIdentityProvider())",
    );
    expect(container).not.toContain("withTestAuth(new MockIdentityProvider");
  });

  it("auto signs in once through the session provider and persists real tokens", () => {
    const provider = read("../contexts/authentication-session.tsx");

    expect(provider).toContain("resolveTestAuth(appEnv)");
    expect(provider).toContain("autoSignInWithTestAuth");
    expect(provider).toContain(
      "container.identity.signIn.execute(credentials)",
    );
    expect(provider).toContain("establishSessionTokens(session)");
    expect(provider).toContain("rememberSignInNotice(");
    expect(provider).toContain("autoSignInPromiseRef");
    expect(provider).toContain(
      "setUser(createUserFromIdToken(session.idToken))",
    );
  });

  it("prefills the Sign in form in test-auth mode via the env helper", () => {
    const signInRoute = read("../router/routes/sign-in.tsx");

    expect(signInRoute).toContain("initialSignInFields(appEnv)");
    expect(signInRoute).not.toContain("sessionStorage");
    expect(signInRoute).not.toContain("VITE_TEST_AUTH_PASSWORD");
  });

  it("routes the root landing to Sign in in test-auth mode when unauthenticated", () => {
    const indexRoute = read("../router/routes/index.tsx");

    expect(indexRoute).toContain("resolveTestAuth(appEnv).enabled");
    expect(indexRoute).toContain('throw redirect({ to: "/sign-in" })');
  });

  it("keeps test-auth adapters free of logging and URL token/credential leaks", () => {
    const implementation = read(
      "../adapters/identity-provider/test-auth/implementation.ts",
    );
    const autoSignIn = read("./test-auth-auto-sign-in.ts");
    const config = read("../config/test-auth.ts");
    const sources = [implementation, autoSignIn, config].join("\n");

    expect(sources).not.toContain("console.");
    expect(sources).not.toContain("logger");
    expect(sources).not.toContain("URLSearchParams");
    expect(sources).not.toContain("location.");
  });
});
