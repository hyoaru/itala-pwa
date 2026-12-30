/// <reference types="node" />
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (relativePath: string) =>
  readFileSync(new URL(relativePath, import.meta.url), "utf8");

describe("reset password routes", () => {
  it("registers /forgot-password and /reset-password in the generated route tree", () => {
    const routeTree = read("./routeTree.gen.ts");

    expect(routeTree).toMatch(/id:\s*["']\/forgot-password["']/);
    expect(routeTree).toMatch(/path:\s*["']\/forgot-password["']/);
    expect(routeTree).toMatch(/id:\s*["']\/reset-password["']/);
    expect(routeTree).toMatch(/path:\s*["']\/reset-password["']/);
  });

  it("wires Reset password to ForgotPassword and keeps the email in memory", () => {
    const resetRequestRoute = read("./routes/forgot-password.tsx");

    expect(resetRequestRoute).toContain('createFileRoute("/forgot-password")');
    expect(resetRequestRoute).toContain('throw redirect({ to: "/dashboard" })');
    expect(resetRequestRoute).toContain("<ResetPasswordScreen");
    expect(resetRequestRoute).toContain("submitResetRequest");
    expect(resetRequestRoute).toContain("rememberPasswordResetEmail");
    expect(resetRequestRoute).toContain("readResetPasswordNotice");
    expect(resetRequestRoute).toContain("clearResetPasswordNotice");
    expect(resetRequestRoute).not.toContain("sessionStorage");
    expect(resetRequestRoute).not.toContain("localStorage");
    expect(resetRequestRoute).not.toContain("toast");
  });

  it("gates New password on the in-memory email and returns to Sign in with a notice", () => {
    const newPasswordRoute = read("./routes/reset-password.tsx");

    expect(newPasswordRoute).toContain('createFileRoute("/reset-password")');
    expect(newPasswordRoute).toContain('throw redirect({ to: "/dashboard" })');
    expect(newPasswordRoute).toContain("if (!readPasswordResetEmail())");
    expect(newPasswordRoute).toContain(
      "rememberResetPasswordNotice(PASSWORD_RESET_START_AGAIN_NOTICE)",
    );
    expect(newPasswordRoute).toContain(
      'throw redirect({ to: "/forgot-password" })',
    );
    expect(newPasswordRoute).toContain("<NewPasswordScreen");
    expect(newPasswordRoute).toContain("submitNewPassword");
    expect(newPasswordRoute).toContain("resendNewPasswordCode");
    expect(newPasswordRoute).toContain("rememberSignInNotice(notice)");
    expect(newPasswordRoute).toContain('navigate({ to: "/sign-in" })');
    expect(newPasswordRoute).toContain("onSignIn={clearPasswordResetEmail}");
    expect(newPasswordRoute).not.toContain("sessionStorage");
    expect(newPasswordRoute).not.toContain("localStorage");
    expect(newPasswordRoute).not.toContain("toast");
  });

  it("maps successful resets through the Sign in notice seam", () => {
    const viewModel = read(
      "../components/new-password/new-password-view-model.ts",
    );

    expect(viewModel).toContain("PASSWORD_RESET_COMPLETE_NOTICE");
    expect(viewModel).toContain(
      "deps.navigateSignIn(PASSWORD_RESET_COMPLETE_NOTICE)",
    );
  });
});
