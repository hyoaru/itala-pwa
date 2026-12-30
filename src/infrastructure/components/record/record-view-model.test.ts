import { describe, expect, it } from "vitest";
import { mockAccounts } from "@/infrastructure/adapters/mock/seed";
import {
  accountTileFor,
  attemptKeyFor,
  buildConfirmationEntry,
  formatAmountInput,
  formatBrowseRecordedNote,
  formatDateTimeDisplay,
  formatSavedDate,
  initialRecordState,
  setRecordDirection,
  swapRecordAccounts,
  toOccurredAt,
  validateRecordForm,
} from "./record-view-model";

describe("record view model", () => {
  it("starts with guide 09's sample flow A values and default accounts", () => {
    const state = initialRecordState(mockAccounts());

    expect(state).toMatchObject({
      direction: "out",
      amount: "1,250.00",
      description: "Weekly groceries",
      occurredAt: "2026-11-20T09:41",
      fromAccountId: "mock-cash",
      toAccountId: "mock-groceries",
      splitActive: false,
    });
  });

  it("formats comma-grouped amount input with up to two decimals", () => {
    expect(formatAmountInput("1250")).toBe("1,250");
    expect(formatAmountInput("1250.5")).toBe("1,250.5");
    expect(formatAmountInput("1250.00")).toBe("1,250.00");
    expect(formatAmountInput("1,250.00")).toBe("1,250.00");
    expect(formatAmountInput("1250.567")).toBe("1,250.56");
    expect(formatAmountInput("abc1250x")).toBe("1,250");
    expect(formatAmountInput(".5")).toBe("0.5");
    expect(formatAmountInput("")).toBe("");
  });

  it("formats date and time for the control and short dates for Entry recorded", () => {
    expect(formatDateTimeDisplay("2026-11-20T09:41")).toBe(
      "Nov 20, 2026 · 9:41 AM",
    );
    expect(formatDateTimeDisplay("2026-11-18T08:00")).toBe(
      "Nov 18, 2026 · 8:00 AM",
    );
    expect(formatDateTimeDisplay("2026-11-12T18:15")).toBe(
      "Nov 12, 2026 · 6:15 PM",
    );
    expect(formatDateTimeDisplay("2026-11-20T00:05")).toBe(
      "Nov 20, 2026 · 12:05 AM",
    );
    expect(formatDateTimeDisplay("")).toBe("");
    expect(formatSavedDate("2026-11-20T09:41")).toBe("Nov 20");
    expect(formatSavedDate("")).toBe("");
  });

  it("switches direction without clearing amount, description or date and time", () => {
    const accounts = mockAccounts();
    const initial = initialRecordState(accounts);
    const edited = {
      ...initial,
      amount: "8,000.00",
      description: "Payday",
      occurredAt: "2026-11-18T08:00",
      splitActive: true,
    };

    const moneyIn = setRecordDirection(edited, "in", accounts);
    expect(moneyIn).toMatchObject({
      direction: "in",
      amount: "8,000.00",
      description: "Payday",
      occurredAt: "2026-11-18T08:00",
      fromAccountId: "mock-salary",
      toAccountId: "mock-cash",
      splitActive: false,
    });

    const backOut = setRecordDirection(moneyIn, "out", accounts);
    expect(backOut).toMatchObject({
      direction: "out",
      amount: "8,000.00",
      description: "Payday",
      occurredAt: "2026-11-18T08:00",
      fromAccountId: "mock-cash",
      toAccountId: "mock-groceries",
      splitActive: false,
    });
  });

  it("swaps From and To accounts", () => {
    const state = initialRecordState(mockAccounts());
    expect(swapRecordAccounts(state)).toMatchObject({
      fromAccountId: "mock-groceries",
      toAccountId: "mock-cash",
    });
  });

  it("blocks saving while Description or Date & time is empty with exact copy", () => {
    const base = initialRecordState(mockAccounts());

    expect(
      validateRecordForm({ ...base, description: "  ", occurredAt: "" }),
    ).toEqual({
      ok: false,
      message: "Add a description and a date and time before saving.",
    });
    expect(validateRecordForm({ ...base, description: "" })).toEqual({
      ok: false,
      message: "Add a description before saving.",
    });
    expect(validateRecordForm({ ...base, occurredAt: "" })).toEqual({
      ok: false,
      message: "Choose a date and time before saving.",
    });
  });

  it("plain-words validates zero amount, missing and same accounts", () => {
    const base = initialRecordState(mockAccounts());

    expect(validateRecordForm({ ...base, amount: "0.00" })).toEqual({
      ok: false,
      message: "Add an amount over ₱0.00.",
    });
    expect(validateRecordForm({ ...base, amount: "-50.00" })).toEqual({
      ok: false,
      message: "Add an amount over ₱0.00.",
    });
    expect(validateRecordForm({ ...base, fromAccountId: "" })).toEqual({
      ok: false,
      message: "Choose both accounts before saving.",
    });
    expect(
      validateRecordForm({ ...base, toAccountId: base.fromAccountId }),
    ).toEqual({
      ok: false,
      message: "Choose two different accounts.",
    });
  });

  it("builds money-out and money-in zero-sum two-leg payloads with ISO date-time occurred_at", () => {
    const accounts = mockAccounts();
    const out = validateRecordForm(initialRecordState(accounts));
    expect(out).toEqual({
      ok: true,
      payload: {
        description: "Weekly groceries",
        occurredAt: new Date("2026-11-20T09:41").toISOString(),
        postings: [
          { accountId: "mock-cash", amount: "-1250.00" },
          { accountId: "mock-groceries", amount: "1250.00" },
        ],
      },
    });

    const moneyIn = {
      ...setRecordDirection(initialRecordState(accounts), "in", accounts),
      amount: "8,000.00",
      description: "Payday",
      occurredAt: "2026-11-18T08:00",
    };
    expect(validateRecordForm(moneyIn)).toEqual({
      ok: true,
      payload: {
        description: "Payday",
        occurredAt: new Date("2026-11-18T08:00").toISOString(),
        postings: [
          { accountId: "mock-salary", amount: "-8000.00" },
          { accountId: "mock-cash", amount: "8000.00" },
        ],
      },
    });
    expect(toOccurredAt("2026-11-20T09:41")).toBe(
      new Date("2026-11-20T09:41").toISOString(),
    );
  });

  it("reuses a retry key for the same payload and starts a new key when values change", () => {
    const first = attemptKeyFor(null, "same", () => "key-1");
    expect(first).toEqual({ fingerprint: "same", key: "key-1" });
    expect(attemptKeyFor(first, "same", () => "key-2")).toBe(first);
    expect(attemptKeyFor(first, "changed", () => "key-3")).toEqual({
      fingerprint: "changed",
      key: "key-3",
    });
  });

  it("builds Entry recorded copy for expense and income and the Browse note", () => {
    const accounts = mockAccounts();
    const expense = buildConfirmationEntry(
      initialRecordState(accounts),
      accounts,
    );
    expect(expense).toEqual({
      description: "Weekly groceries",
      amountLabel: "−₱1,250.00",
      accountName: "Cash",
      dateLabel: "Nov 20",
      incoming: false,
    });
    expect(formatBrowseRecordedNote(expense)).toBe(
      "Just recorded: Weekly groceries · −₱1,250.00 · Cash.",
    );

    const incomeState = {
      ...setRecordDirection(initialRecordState(accounts), "in", accounts),
      amount: "8,000.00",
      description: "Payday",
      occurredAt: "2026-11-18T08:00",
    };
    const income = buildConfirmationEntry(incomeState, accounts);
    expect(income).toEqual({
      description: "Payday",
      amountLabel: "+₱8,000.00",
      accountName: "Cash",
      dateLabel: "Nov 18",
      incoming: true,
    });
  });

  it("resolves account tile names and icons and falls back to Choose account", () => {
    const accounts = mockAccounts();
    expect(accountTileFor(accounts, "mock-cash")).toEqual({
      id: "mock-cash",
      name: "Cash",
      icon: "cash",
    });
    expect(accountTileFor(accounts, "mock-groceries")).toEqual({
      id: "mock-groceries",
      name: "Groceries",
      icon: "basket",
    });
    expect(accountTileFor(accounts, "missing")).toEqual({
      id: "",
      name: "Choose account",
    });
  });
});
