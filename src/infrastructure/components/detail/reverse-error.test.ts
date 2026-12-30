import { describe, expect, it } from "vitest";
import {
  AccountNotFoundError,
  AccountValidationError,
} from "@/application/ports/account-repository";
import {
  TransactionAlreadyReversedError,
  TransactionConflictError,
  TransactionLockedError,
  TransactionNotFoundError,
  TransactionValidationError,
} from "@/application/ports/transaction-repository";
import { describeReverseFailure } from "./reverse-error";

describe("describeReverseFailure", () => {
  it("maps a missing or deleted account to a terminal plain-words cause", () => {
    expect(describeReverseFailure(new AccountNotFoundError("a"))).toEqual({
      message:
        "This entry uses a deleted or missing account, so it can't be reversed.",
      terminal: true,
      actionLabel: "Can't be reversed",
    });
  });

  it("maps already reversed to a terminal cause", () => {
    expect(
      describeReverseFailure(new TransactionAlreadyReversedError()),
    ).toEqual({
      message: "Already reversed",
      terminal: true,
      actionLabel: "Already reversed",
    });
  });

  it("maps missing transaction and validation failures to terminal causes", () => {
    expect(
      describeReverseFailure(new TransactionNotFoundError("txn-1")),
    ).toMatchObject({
      message:
        "This transaction is no longer in your history, so it can't be reversed.",
      terminal: true,
      actionLabel: "Can't be reversed",
    });
    expect(
      describeReverseFailure(new TransactionValidationError("bad")),
    ).toMatchObject({
      message:
        "This entry's date or details are incomplete, so it can't be reversed.",
      terminal: true,
      actionLabel: "Can't be reversed",
    });
  });

  it("keeps retry available for locked, conflict and unknown failures", () => {
    expect(describeReverseFailure(new TransactionLockedError())).toMatchObject({
      message: "Another change is still finishing. Try again in a moment.",
      terminal: false,
    });
    expect(
      describeReverseFailure(new TransactionConflictError("changed")),
    ).toMatchObject({
      message: "This transaction changed. Refresh the page and try again.",
      terminal: false,
    });
    expect(describeReverseFailure(new Error("Network Error"))).toMatchObject({
      message:
        "Couldn't reverse this transaction. Check your connection and try again.",
      terminal: false,
    });
    expect(
      describeReverseFailure(new AccountValidationError("bad")),
    ).toMatchObject({ terminal: false });
  });
});
