import { describe, expect, it } from "vitest";
import {
  CREATE_ACCOUNT_COPY,
  SESSION_ENDED_NOTICE,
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
  });
});
