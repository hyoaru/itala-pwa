import { describe, expect, it } from "vitest";
import { SESSION_ENDED_NOTICE } from "./auth-copy";
import { LOADING_COPY, NOT_FOUND_COPY, SAVE_FAILED_NOTICE } from "./state-copy";

describe("shared failure, loading and recovery copy", () => {
  it("pins the record save-failed notice wording", () => {
    expect(SAVE_FAILED_NOTICE).toEqual({
      title: "Couldn't save",
      message: "You're offline. Your entry is still here — slide to try again.",
    });
  });

  it("pins the transaction and account not-found wording", () => {
    expect(NOT_FOUND_COPY).toEqual({
      title: "Not found",
      transactionTitle: "We couldn't find that transaction.",
      accountTitle: "We couldn't find that account.",
      message: "It may have been removed, or the link is out of date.",
      backAction: "Back to Browse",
    });
  });

  it("keeps the session-ended notice with the shared auth notices", () => {
    expect(SESSION_ENDED_NOTICE).toEqual({
      title: "Your session ended",
      message: "Sign in again to pick up where you left off.",
    });
  });

  it("names every polite loading announcement", () => {
    expect(LOADING_COPY).toEqual({
      home: "Loading home",
      browseActivity: "Loading activity",
      browseAccounts: "Loading accounts",
      detail: "Loading transaction",
      accountPreview: "Loading account preview",
    });
  });
});
