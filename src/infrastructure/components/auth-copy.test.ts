import { describe, expect, it } from "vitest";
import {
  CREATE_ACCOUNT_COPY,
  NEW_PASSWORD_COPY,
  PASSWORD_RESET_COMPLETE_NOTICE,
  PASSWORD_RESET_START_AGAIN_NOTICE,
  RESET_PASSWORD_COPY,
  SESSION_ENDED_NOTICE,
  SETTINGS_COPY,
  UNVERIFIED_EMAIL_NOTICE,
  VERIFIED_SIGN_IN_NOTICE,
  VERIFY_EMAIL_COPY,
  VERIFY_REQUIRED_NOTICE,
} from "./auth-copy";

describe("shared auth copy", () => {
  it("pins guide 01 Create account wording", () => {
    expect(CREATE_ACCOUNT_COPY.eyebrow).toBe("A clear beginning");
    expect(CREATE_ACCOUNT_COPY.title).toBe("Start with Itala.");
    expect(CREATE_ACCOUNT_COPY.intro).toBe(
      "A few details, then a clear place for your money.",
    );
    expect(CREATE_ACCOUNT_COPY.passwordHint).toBe(
      "Use 8 or more characters with a capital, a number and a symbol.",
    );
    expect(CREATE_ACCOUNT_COPY.submit).toBe("Create account");
    expect(CREATE_ACCOUNT_COPY.signInPrompt).toBe("Already have an account?");
    expect(CREATE_ACCOUNT_COPY.signInAction).toBe("Sign in");
  });

  it("pins guide 02 Verify email wording and expiry note", () => {
    expect(VERIFY_EMAIL_COPY.eyebrow).toBe("Check your email");
    expect(VERIFY_EMAIL_COPY.title).toBe("Verify your email.");
    expect(VERIFY_EMAIL_COPY.expiryNote).toBe(
      "Codes expire after 24 hours. You can send up to 5 new codes an hour.",
    );
    expect(VERIFY_EMAIL_COPY.submit).toBe("Verify email");
    expect(VERIFY_EMAIL_COPY.resendAction).toBe("Send a new code");
    expect(VERIFY_EMAIL_COPY.alreadyVerifiedPrompt).toBe("Already verified?");
    expect(VERIFY_EMAIL_COPY.signInAction).toBe("Sign in");
  });

  it("pins guide 04 Reset password wording", () => {
    expect(RESET_PASSWORD_COPY.wordmark).toBe("Itala");
    expect(RESET_PASSWORD_COPY.eyebrow).toBe("A small reset");
    expect(RESET_PASSWORD_COPY.title).toBe("Reset your password.");
    expect(RESET_PASSWORD_COPY.intro).toBe(
      "Enter your email for a 6-digit code.",
    );
    expect(RESET_PASSWORD_COPY.emailLabel).toBe("Email");
    expect(RESET_PASSWORD_COPY.submit).toBe("Send reset code");
    expect(RESET_PASSWORD_COPY.backToSignIn).toBe("Back to sign in");
  });

  it("pins guide 05 New password wording", () => {
    expect(NEW_PASSWORD_COPY.wordmark).toBe("Itala");
    expect(NEW_PASSWORD_COPY.eyebrow).toBe("Check your email");
    expect(NEW_PASSWORD_COPY.title).toBe("Pick a new password.");
    expect(NEW_PASSWORD_COPY.intro("jiya@example.com")).toBe(
      "We sent a 6-digit code to jiya@example.com.",
    );
    expect(NEW_PASSWORD_COPY.codeLabel).toBe("Code");
    expect(NEW_PASSWORD_COPY.newPasswordLabel).toBe("New password");
    expect(NEW_PASSWORD_COPY.confirmPasswordLabel).toBe("Confirm new password");
    expect(NEW_PASSWORD_COPY.passwordHint).toBe(
      "Use 8 or more characters with a capital, a number and a symbol.",
    );
    expect(NEW_PASSWORD_COPY.submit).toBe("Reset password");
    expect(NEW_PASSWORD_COPY.resendPrompt).toBe("Didn’t get it?");
    expect(NEW_PASSWORD_COPY.resendAction).toBe("Send a new code");
    expect(NEW_PASSWORD_COPY.backToSignIn).toBe("Back to sign in");
  });

  it("pins guide 16 Settings wording", () => {
    expect(SETTINGS_COPY.eyebrow).toBe("Your space");
    expect(SETTINGS_COPY.title).toBe("Settings");
    expect(SETTINGS_COPY.backLabel).toBe("Back to home");
    expect(SETTINGS_COPY.modeTitle).toBe("Jiya mode");
    expect(SETTINGS_COPY.modeCopy).toBe(
      "Pink accent and Baloo 2 titles for your space.",
    );
    expect(SETTINGS_COPY.modes).toEqual({ default: "Default", jiya: "Jiya" });
    expect(SETTINGS_COPY.signOut).toBe("Sign out");
  });

  it("keeps auth notice copy in the same shared module", () => {
    expect(UNVERIFIED_EMAIL_NOTICE.title).toBe("Check your email");
    expect(UNVERIFIED_EMAIL_NOTICE.message).toBe(
      "This email isn't verified yet. Check your inbox for the code.",
    );
    expect(VERIFY_REQUIRED_NOTICE.message).toBe(
      "Sign in again to finish verifying your email.",
    );
    expect(VERIFIED_SIGN_IN_NOTICE.message).toBe("Sign in to continue.");
    expect(SESSION_ENDED_NOTICE.message).toBe(
      "Sign in again to pick up where you left off.",
    );
    expect(PASSWORD_RESET_COMPLETE_NOTICE.title).toBe("Password updated");
    expect(PASSWORD_RESET_COMPLETE_NOTICE.message).toBe(
      "Sign in with your new password.",
    );
    expect(PASSWORD_RESET_START_AGAIN_NOTICE.message).toBe(
      "Enter your email for a fresh 6-digit code.",
    );
  });
});
