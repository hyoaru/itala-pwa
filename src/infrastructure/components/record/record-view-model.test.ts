import { describe, expect, it } from "vitest";
import { Account } from "@/domain/entities";
import { mockAccounts } from "@/infrastructure/adapters/mock/seed";
import {
  accountTileFor,
  addSplitDestination,
  attemptKeyFor,
  buildConfirmationEntry,
  formatAmountInput,
  formatBrowseRecordedNote,
  formatDateTimeDisplay,
  formatSavedDate,
  initialRecordState,
  removeSplitDestination,
  setRecordDirection,
  splitCaptionFor,
  splitToggleLabelFor,
  SWAP_BLOCKED_BY_SPLIT_MESSAGE,
  swapRecordAccounts,
  toOccurredAt,
  toggleRecordSplit,
  updateSplitDestination,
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
    expect(state.splitDestinations).toEqual([
      { id: "split-1", accountId: "mock-groceries", amount: "600.00" },
      { id: "split-2", accountId: "mock-transport", amount: "250.00" },
    ]);
  });

  it("toggles guide 11's split demo and returns to the single form keeping values", () => {
    const accounts = mockAccounts();
    const initial = initialRecordState(accounts);
    expect(splitToggleLabelFor(initial)).toBe("Split across 3 accounts");

    const split = toggleRecordSplit(initial, accounts);
    expect(split).toMatchObject({
      splitActive: true,
      direction: "out",
      amount: "850.00",
      description: "Split",
      occurredAt: "2026-11-12T18:15",
      fromAccountId: "mock-cash",
    });
    expect(split.splitDestinations).toEqual([
      { id: "split-1", accountId: "mock-groceries", amount: "600.00" },
      { id: "split-2", accountId: "mock-transport", amount: "250.00" },
    ]);
    expect(splitToggleLabelFor(split)).toBe("Use one account");
    expect(splitCaptionFor(split, accounts)).toBe(
      "Cash pays ₱850.00 · destinations receive",
    );

    const single = toggleRecordSplit(split, accounts);
    expect(single.splitActive).toBe(false);
    expect(single).toMatchObject({
      amount: "850.00",
      description: "Split",
      occurredAt: "2026-11-12T18:15",
    });
    expect(splitToggleLabelFor(single)).toBe("Split across 3 accounts");
  });

  it("keeps edited values when opening split from an edited single entry", () => {
    const accounts = mockAccounts();
    const edited = {
      ...initialRecordState(accounts),
      amount: "990.00",
      description: "Rent",
      occurredAt: "2026-11-21T10:00",
    };
    const split = toggleRecordSplit(edited, accounts);
    expect(split).toMatchObject({
      splitActive: true,
      amount: "990.00",
      description: "Rent",
      occurredAt: "2026-11-21T10:00",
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
    expect(moneyIn.splitDestinations).toEqual(initial.splitDestinations);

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

  it("swaps From and To accounts, but blocks the swap while split is active", () => {
    const accounts = mockAccounts();
    const state = initialRecordState(accounts);
    expect(swapRecordAccounts(state)).toMatchObject({
      fromAccountId: "mock-groceries",
      toAccountId: "mock-cash",
    });

    const split = toggleRecordSplit(state, accounts);
    expect(swapRecordAccounts(split)).toBe(split);
    expect(SWAP_BLOCKED_BY_SPLIT_MESSAGE).toBe(
      "Turn off the split before switching accounts.",
    );
  });

  it("updates split destination rows and supports 2..32 postings", () => {
    const accounts = mockAccounts();
    const split = toggleRecordSplit(initialRecordState(accounts), accounts);

    const changed = updateSplitDestination(split, 0, {
      accountId: "mock-transport",
      amount: "500.00",
    });
    expect(changed.splitDestinations[0]).toEqual({
      id: "split-1",
      accountId: "mock-transport",
      amount: "500.00",
    });

    let capped = changed;
    for (let index = 0; index < 40; index++) {
      capped = addSplitDestination(capped, accounts);
    }
    expect(capped.splitDestinations).toHaveLength(31);
    expect(1 + capped.splitDestinations.length).toBe(32);
    const trimmed = removeSplitDestination(capped, 30);
    expect(trimmed.splitDestinations).toHaveLength(30);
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

  it("builds a zero-sum N-leg split payload with ISO occurred_at and repeated accounts", () => {
    const accounts = mockAccounts();
    const split = toggleRecordSplit(initialRecordState(accounts), accounts);
    const occurredAt = new Date("2026-11-12T18:15").toISOString();

    expect(validateRecordForm(split)).toEqual({
      ok: true,
      payload: {
        description: "Split",
        occurredAt,
        postings: [
          { accountId: "mock-cash", amount: "-850.00" },
          { accountId: "mock-groceries", amount: "600.00" },
          { accountId: "mock-transport", amount: "250.00" },
        ],
      },
    });

    const repeated = updateSplitDestination(split, 1, {
      accountId: "mock-groceries",
      amount: "250.00",
    });
    expect(validateRecordForm(repeated)).toEqual({
      ok: true,
      payload: {
        description: "Split",
        occurredAt,
        postings: [
          { accountId: "mock-cash", amount: "-850.00" },
          { accountId: "mock-groceries", amount: "600.00" },
          { accountId: "mock-groceries", amount: "250.00" },
        ],
      },
    });
  });

  it("plain-words validates split totals, shares, accounts, count and required fields", () => {
    const accounts = mockAccounts();
    const split = toggleRecordSplit(initialRecordState(accounts), accounts);
    const [first, second] = split.splitDestinations;

    expect(validateRecordForm({ ...split, amount: "900.00" })).toEqual({
      ok: false,
      message: "Split amounts need to add up to ₱900.00.",
    });
    expect(
      validateRecordForm({
        ...split,
        splitDestinations: [first, { ...second, amount: "0.00" }],
      }),
    ).toEqual({
      ok: false,
      message: "Add an amount over ₱0.00 for each destination.",
    });
    expect(
      validateRecordForm({
        ...split,
        splitDestinations: [first, { ...second, amount: "-250.00" }],
      }),
    ).toEqual({
      ok: false,
      message: "Add an amount over ₱0.00 for each destination.",
    });
    expect(validateRecordForm({ ...split, amount: "0.00" })).toEqual({
      ok: false,
      message: "Add an amount over ₱0.00.",
    });
    expect(validateRecordForm({ ...split, amount: "-850.00" })).toEqual({
      ok: false,
      message: "Add an amount over ₱0.00.",
    });
    expect(validateRecordForm({ ...split, fromAccountId: "" })).toEqual({
      ok: false,
      message: "Choose the account that pays before saving.",
    });
    expect(
      validateRecordForm({
        ...split,
        splitDestinations: [{ ...first, accountId: "" }, second],
      }),
    ).toEqual({
      ok: false,
      message: "Choose an account for every destination before saving.",
    });
    expect(
      validateRecordForm({
        ...split,
        splitDestinations: [{ ...first, accountId: "mock-cash" }, second],
      }),
    ).toEqual({
      ok: false,
      message: "A destination can't be the same account that pays.",
    });
    expect(
      validateRecordForm({ ...split, description: " ", occurredAt: "" }),
    ).toEqual({
      ok: false,
      message: "Add a description and a date and time before saving.",
    });
    expect(validateRecordForm({ ...split, description: "" })).toEqual({
      ok: false,
      message: "Add a description before saving.",
    });
    expect(validateRecordForm({ ...split, occurredAt: "" })).toEqual({
      ok: false,
      message: "Choose a date and time before saving.",
    });
  });

  it("accepts 32 split postings, rejects more, and keeps the postings zero-sum", () => {
    const accounts = mockAccounts();
    const split = toggleRecordSplit(initialRecordState(accounts), accounts);
    const destinations = Array.from({ length: 31 }, (_, index) => ({
      id: `split-${index + 1}`,
      accountId: index % 2 === 0 ? "mock-groceries" : "mock-transport",
      amount: "1.00",
    }));
    const valid = validateRecordForm({
      ...split,
      amount: "31.00",
      splitDestinations: destinations,
    });
    expect(valid.ok).toBe(true);
    if (valid.ok) {
      expect(valid.payload.postings).toHaveLength(32);
      expect(valid.payload.postings[0]).toEqual({
        accountId: "mock-cash",
        amount: "-31.00",
      });
      const sum = valid.payload.postings.reduce(
        (total, posting) => total + Math.round(Number(posting.amount) * 100),
        0,
      );
      expect(sum).toBe(0);
    }

    expect(
      validateRecordForm({
        ...split,
        amount: "32.00",
        splitDestinations: [
          ...destinations,
          {
            id: "split-32",
            accountId: "mock-groceries",
            amount: "1.00",
          },
        ],
      }),
    ).toEqual({
      ok: false,
      message: "A split can have up to 32 postings.",
    });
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

  it("builds split Entry recorded context in plain words and the Browse note", () => {
    const accounts = mockAccounts();
    const split = toggleRecordSplit(initialRecordState(accounts), accounts);
    const entry = buildConfirmationEntry(split, accounts);
    expect(entry).toEqual({
      description: "Split",
      amountLabel: "−₱850.00",
      accountName: "Cash → Groceries + Transport",
      dateLabel: "Nov 12",
      incoming: false,
      note: "Cash pays ₱850.00. Groceries receives ₱600.00 and Transport receives ₱250.00.",
    });
    expect(formatBrowseRecordedNote(entry)).toBe(
      "Just recorded: Split · −₱850.00 · Cash → Groceries + Transport.",
    );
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

  it("defaults Money in to an income account and an asset account by type for custom names", () => {
    const at = new Date("2026-11-01T00:00:00Z");
    const customAccounts = [
      new Account({
        id: "qa-cash",
        name: "QA Cash",
        balance: "0",
        type: "asset",
        icon: "cash",
        createdAt: at,
        updatedAt: at,
      }),
      new Account({
        id: "qa-groceries",
        name: "QA Groceries",
        balance: "0",
        type: "expense",
        icon: "basket",
        createdAt: at,
        updatedAt: at,
      }),
      new Account({
        id: "qa-salary",
        name: "QA Salary",
        balance: "0",
        type: "income",
        icon: "briefcase",
        createdAt: at,
        updatedAt: at,
      }),
    ];
    const initial = initialRecordState(customAccounts);
    expect(initial).toMatchObject({
      direction: "out",
      fromAccountId: "qa-cash",
      toAccountId: "qa-groceries",
    });

    const moneyIn = setRecordDirection(initial, "in", customAccounts);
    expect(moneyIn).toMatchObject({
      direction: "in",
      fromAccountId: "qa-salary",
      toAccountId: "qa-cash",
    });
    expect(moneyIn.amount).toBe(initial.amount);
    expect(moneyIn.description).toBe(initial.description);
    expect(moneyIn.occurredAt).toBe(initial.occurredAt);
    expect(moneyIn.splitActive).toBe(false);
  });

  it("falls back to the name-based Money in defaults when no matching type accounts exist", () => {
    const at = new Date("2026-11-01T00:00:00Z");
    const accounts = [
      new Account({
        id: "salary-asset",
        name: "Salary",
        balance: "0",
        type: "asset",
        createdAt: at,
        updatedAt: at,
      }),
      new Account({
        id: "cash-expense",
        name: "Cash",
        balance: "0",
        type: "expense",
        createdAt: at,
        updatedAt: at,
      }),
    ];

    const state = setRecordDirection(
      initialRecordState(mockAccounts()),
      "in",
      accounts,
    );

    expect(state).toMatchObject({
      fromAccountId: "salary-asset",
      toAccountId: "cash-expense",
    });
  });
});
