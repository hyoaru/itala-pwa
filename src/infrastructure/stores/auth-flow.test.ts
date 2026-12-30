import { beforeEach, describe, expect, it } from "vitest";
import { UNVERIFIED_EMAIL_NOTICE } from "../components/auth-copy";
import {
  clearPendingSignUp,
  readPendingSignUp,
  rememberPendingSignUp,
  rememberSignInNotice,
  rememberVerifyNotice,
  resetAuthFlow,
  takeSignInNotice,
  takeVerifyNotice,
} from "./auth-flow";

describe("in-memory auth flow", () => {
  beforeEach(() => {
    resetAuthFlow();
  });

  it("holds pending sign-up credentials in memory and clears them", () => {
    rememberPendingSignUp({
      email: "jiya@example.com",
      password: "Password1!",
    });

    expect(readPendingSignUp()).toEqual({
      email: "jiya@example.com",
      password: "Password1!",
    });

    clearPendingSignUp();
    expect(readPendingSignUp()).toBeNull();
  });

  it("keeps sign-in notices for one read", () => {
    rememberSignInNotice(UNVERIFIED_EMAIL_NOTICE);

    expect(takeSignInNotice()).toEqual(UNVERIFIED_EMAIL_NOTICE);
    expect(takeSignInNotice()).toBeNull();
  });

  it("keeps verify notices for one read", () => {
    rememberVerifyNotice(UNVERIFIED_EMAIL_NOTICE);

    expect(takeVerifyNotice()).toEqual(UNVERIFIED_EMAIL_NOTICE);
    expect(takeVerifyNotice()).toBeNull();
  });

  it("resets pending credentials and notices together", () => {
    rememberPendingSignUp({
      email: "jiya@example.com",
      password: "Password1!",
    });
    rememberSignInNotice(UNVERIFIED_EMAIL_NOTICE);
    rememberVerifyNotice(UNVERIFIED_EMAIL_NOTICE);

    resetAuthFlow();

    expect(readPendingSignUp()).toBeNull();
    expect(takeSignInNotice()).toBeNull();
    expect(takeVerifyNotice()).toBeNull();
  });
});
