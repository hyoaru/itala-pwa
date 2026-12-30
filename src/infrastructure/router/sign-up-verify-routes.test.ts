/// <reference types="node" />
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (relativePath: string) =>
  readFileSync(new URL(relativePath, import.meta.url), "utf8");

describe("sign up and verify routes", () => {
  it("registers /sign-up and /verify in the generated route tree", () => {
    const routeTree = read("./routeTree.gen.ts");

    expect(routeTree).toMatch(/id:\s*["']\/sign-up["']/);
    expect(routeTree).toMatch(/path:\s*["']\/sign-up["']/);
    expect(routeTree).toMatch(/id:\s*["']\/verify["']/);
    expect(routeTree).toMatch(/path:\s*["']\/verify["']/);
  });

  it("wires Create account to Cognito SignUp and keeps credentials in memory", () => {
    const signUpRoute = read("./routes/sign-up.tsx");

    expect(signUpRoute).toContain('createFileRoute("/sign-up")');
    expect(signUpRoute).toContain('throw redirect({ to: "/dashboard" })');
    expect(signUpRoute).toContain("<SignUpScreen");
    expect(signUpRoute).toContain("submitSignUp");
    expect(signUpRoute).toContain("rememberPendingSignUp");
    expect(signUpRoute).not.toContain("sessionStorage");
    expect(signUpRoute).not.toContain("localStorage");
  });

  it("gates Verify email on pending credentials and signs in only after ConfirmSignUp", () => {
    const verifyRoute = read("./routes/verify.tsx");

    expect(verifyRoute).toContain('createFileRoute("/verify")');
    expect(verifyRoute).toContain('throw redirect({ to: "/dashboard" })');
    expect(verifyRoute).toContain("if (!readPendingSignUp())");
    expect(verifyRoute).toContain(
      "rememberSignInNotice(VERIFY_REQUIRED_NOTICE)",
    );
    expect(verifyRoute).toContain('throw redirect({ to: "/sign-in" })');
    expect(verifyRoute).toContain("<VerifyEmailScreen");
    expect(verifyRoute).toContain("submitVerification");
    expect(verifyRoute).toContain("resendVerificationCode");
    expect(verifyRoute).toContain("signInMutation");
    expect(verifyRoute).toContain("rememberSignInNotice(nextNotice)");
    expect(verifyRoute).toContain("onSignIn={clearPendingSignUp}");
    expect(verifyRoute).not.toContain("sessionStorage");
    expect(verifyRoute).not.toContain("localStorage");
  });

  it("surfaces unverified sign-in through the ticket 08 notice seam", () => {
    const signInRoute = read("./routes/sign-in.tsx");

    expect(signInRoute).toContain("readSignInNotice");
    expect(signInRoute).toContain("notice={notice}");
    expect(signInRoute).toContain("UNVERIFIED_EMAIL_NOTICE");
    expect(signInRoute).toContain("rememberVerifyNotice");
    expect(signInRoute).toContain(
      "rememberPendingVerification: rememberPendingSignUp",
    );
    expect(signInRoute).not.toContain("sessionStorage");
  });
});
