/// <reference types="node" />
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (relativePath: string) =>
  readFileSync(new URL(relativePath, import.meta.url), "utf8");

describe("session ended recovery wiring", () => {
  it("clears the session and remembers the notice and prior location on refresh expiry", () => {
    const provider = read("../contexts/authentication-session.tsx");
    const container = read("../container.ts");
    const refreshQueue = read("../auth/refresh-queue.ts");

    expect(refreshQueue).toContain("clearSessionTokens(this.storage())");
    expect(refreshQueue).toContain("this.dependencies.onExpired()");
    expect(container).toContain(
      'onExpired: () => sessionEvents.emit("expired")',
    );
    expect(provider).toContain('sessionEvents.on("expired"');
    expect(provider).toContain("rememberSessionEnded(browserAppLocation())");
    expect(provider).toContain("clearSession()");
  });

  it("routes unauthenticated protected screens to Sign in without looping", () => {
    const root = read("./routes/__root.tsx");

    expect(root).toContain("isProtectedAppPath(pathname)");
    expect(root).toContain('navigate({ to: "/sign-in", replace: true })');
    expect(root).toContain("authenticationSession.isLoading");
  });

  it("keeps the Sign in notice seam and consumes the return path on success", () => {
    const signInRoute = read("./routes/sign-in.tsx");

    expect(signInRoute).toContain("readSignInNotice");
    expect(signInRoute).toContain("notice={notice}");
    expect(signInRoute).toContain("clearSignInNotice");
    expect(signInRoute).toContain("consumeReturnPath: takeSignInReturnPath");
    expect(signInRoute).toContain("navigate({ href: to })");
    expect(signInRoute).not.toContain("SESSION_ENDED_NOTICE");
    expect(signInRoute).not.toContain("rememberSignInNotice");
  });
});
