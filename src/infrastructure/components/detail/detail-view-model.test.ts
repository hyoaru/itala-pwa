import { describe, expect, it } from "vitest";
import { Account, Transaction } from "@/domain/entities";
import { TransactionType } from "@/domain/value-objects";
import {
  mockAccounts,
  mockReversedTransactions,
  mockTransactions,
} from "@/infrastructure/adapters/mock/seed";
import { buildDetailView } from "./detail-view-model";

const transactionById = (
  transactions: ReturnType<typeof mockTransactions>,
  id: string,
) => {
  const transaction = transactions.find((item) => item.id === id);
  if (!transaction) throw new Error(`Missing transaction ${id}`);
  return transaction;
};

const linesWithoutKeys = (
  view: ReturnType<typeof buildDetailView>,
): Array<Record<string, unknown>> =>
  view.lines.map((line) => {
    const { key: _key, ...rest } = line;
    return rest;
  });

describe("detail view model", () => {
  it("builds guide 14's normal Weekly groceries layout with icons and signed flow lines", () => {
    const view = buildDetailView(
      transactionById(mockTransactions(), "mock-txn-groceries"),
      mockAccounts(),
    );

    expect(view.description).toBe("Weekly groceries");
    expect(view.dateTypeLabel).toBe("Nov 20 · Expense");
    expect(view.mark).toBe("−");
    expect(view.amountLabel).toBe("−₱1,250.00");
    expect(view.incoming).toBe(false);
    expect(view.heroAriaLabel).toBe("Weekly groceries, November 20, expense");
    expect(linesWithoutKeys(view)).toEqual([
      {
        kind: "account",
        label: "Cash pays",
        value: "−₱1,250.00",
        icon: "cash",
        incoming: false,
      },
      {
        kind: "account",
        label: "Groceries receives",
        value: "+₱1,250.00",
        icon: "basket",
        incoming: true,
      },
      {
        kind: "type",
        label: "Type",
        value: "Expense",
        incoming: false,
      },
    ]);
    expect(view.explanation).toBe(
      "Money out of Cash. Groceries receives the same amount.",
    );
    expect(view.notice).toBeUndefined();
    expect(view.reverseAction).toEqual({
      kind: "enabled",
      label: "Reverse transaction",
    });
  });

  it("builds the three-leg split flow lines with each account's icon and plain Type Split", () => {
    const view = buildDetailView(
      transactionById(mockTransactions(), "mock-txn-split"),
      mockAccounts(),
    );

    expect(view.dateTypeLabel).toBe("Nov 12 · Split");
    expect(view.mark).toBe("↗");
    expect(view.amountLabel).toBe("−₱850.00");
    expect(linesWithoutKeys(view)).toEqual([
      {
        kind: "account",
        label: "Cash pays",
        value: "−₱850.00",
        icon: "cash",
        incoming: false,
      },
      {
        kind: "account",
        label: "Groceries receives",
        value: "+₱600.00",
        icon: "basket",
        incoming: true,
      },
      {
        kind: "account",
        label: "Transport receives",
        value: "+₱250.00",
        icon: "bus",
        incoming: true,
      },
      {
        kind: "type",
        label: "Type",
        value: "Split",
        incoming: false,
      },
    ]);
    expect(view.explanation).toBe(
      "Cash pays ₱850.00. Groceries receives ₱600.00 and Transport receives ₱250.00.",
    );
  });

  it("builds guide 18's reversed original notice, link, kept lines and disabled action", () => {
    const view = buildDetailView(
      transactionById(mockReversedTransactions(), "mock-reversed-groceries"),
      mockAccounts(),
    );

    expect(view.dateTypeLabel).toBe("Nov 20 · Expense");
    expect(view.amountLabel).toBe("−₱1,250.00");
    expect(view.notice).toEqual({
      ariaLabel: "Reversed entry",
      title: "Reversed Nov 22",
      text: "Kept in history · removed from lists.",
      linkLabel: "View reversal",
      linkTransactionId: "mock-reversed-groceries-reversal",
      linkOccurredAt: new Date("2026-11-22T00:00:00Z"),
    });
    expect(view.lines.map((line) => line.label)).toEqual([
      "Cash pays",
      "Groceries receives",
      "Type",
    ]);
    expect(view.lines[2]).toMatchObject({ kind: "type", value: "Expense" });
    expect(view.explanation).toBe(
      "Money out of Cash. Groceries receives the same amount.",
    );
    expect(view.reverseAction).toEqual({
      kind: "disabled",
      label: "Already reversed",
    });
    expect(view.heroAriaLabel).toBe(
      "Weekly groceries, November 20, expense, reversed November 22",
    );
  });

  it("builds guide 19's reversal detail with reversed lines, Type Reversal, link back and no action", () => {
    const view = buildDetailView(
      transactionById(
        mockReversedTransactions(),
        "mock-reversed-groceries-reversal",
      ),
      mockAccounts(),
    );

    expect(view.dateTypeLabel).toBe("Nov 22 · Reversal");
    expect(view.mark).toBe("+");
    expect(view.amountLabel).toBe("+₱1,250.00");
    expect(view.incoming).toBe(true);
    expect(view.heroAriaLabel).toBe("Weekly groceries reversal, November 22");
    expect(view.notice).toEqual({
      ariaLabel: "Reversal of an earlier entry",
      title: "Reversal of Nov 20",
      text: "Linked to the original entry.",
      linkLabel: "View original",
      linkTransactionId: "mock-reversed-groceries",
      linkOccurredAt: new Date("2026-11-20T00:00:00Z"),
    });
    expect(linesWithoutKeys(view)).toEqual([
      {
        kind: "account",
        label: "Cash receives",
        value: "+₱1,250.00",
        icon: "cash",
        incoming: true,
      },
      {
        kind: "account",
        label: "Groceries pays",
        value: "−₱1,250.00",
        icon: "basket",
        incoming: false,
      },
      {
        kind: "type",
        label: "Type",
        value: "Reversal",
        incoming: false,
      },
    ]);
    expect(view.explanation).toBe(
      "Cash receives ₱1,250.00. Groceries pays it back.",
    );
    expect(view.reverseAction).toEqual({ kind: "none" });
  });

  it("uses curated icon overrides and type defaults when resolving flow-line icons", () => {
    const transaction = transactionById(
      mockTransactions(),
      "mock-txn-groceries",
    );
    const accounts = [
      new Account({
        id: "mock-cash",
        name: "Cash",
        balance: "0",
        type: "asset",
        icon: "bank",
        createdAt: new Date("2026-11-01T00:00:00Z"),
        updatedAt: new Date("2026-11-01T00:00:00Z"),
      }),
      new Account({
        id: "mock-groceries",
        name: "Groceries",
        balance: "0",
        type: "expense",
        createdAt: new Date("2026-11-01T00:00:00Z"),
        updatedAt: new Date("2026-11-01T00:00:00Z"),
      }),
    ];

    const view = buildDetailView(transaction, accounts);

    expect(view.lines[0]).toMatchObject({ icon: "bank" });
    expect(view.lines[1]).toMatchObject({ icon: "receipt" });
  });

  it("falls back to a plain deleted-account label when metadata is missing", () => {
    const view = buildDetailView(
      transactionById(mockTransactions(), "mock-txn-groceries"),
      [],
    );

    expect(view.lines[0]).toMatchObject({
      label: "Deleted account pays",
      icon: undefined,
    });
    expect(view.lines[1]).toMatchObject({
      label: "Deleted account receives",
      icon: undefined,
    });
  });

  it("derives hero, type and icons from L4 postings and account metadata", () => {
    const cash = {
      id: "cash-id",
      name: "Cash",
      type: "asset" as const,
      icon: "bank",
    };
    const groceries = {
      id: "groceries-id",
      name: "Groceries",
      type: "expense" as const,
    };
    const original = new Transaction({
      id: "original-id",
      amount: "0",
      type: TransactionType.Expense,
      accountId: "",
      categoryId: "",
      description: "Weekly groceries",
      occurredAt: new Date("2026-11-20T00:00:00Z"),
      createdAt: new Date("2026-11-20T00:00:00Z"),
      updatedAt: new Date("2026-11-20T00:00:00Z"),
      postings: [
        { accountId: "cash-id", amount: "-1250.00", account: cash },
        { accountId: "groceries-id", amount: "1250.00", account: groceries },
      ],
      reversedAt: new Date("2026-11-22T00:00:00Z"),
      reversedByTransactionId: "reversal-id",
      reversedByOccurredAt: new Date("2026-11-22T00:00:00Z"),
    });

    const originalView = buildDetailView(original, []);

    expect(originalView.dateTypeLabel).toBe("Nov 20 · Expense");
    expect(originalView.amountLabel).toBe("−₱1,250.00");
    expect(originalView.notice).toEqual({
      ariaLabel: "Reversed entry",
      title: "Reversed Nov 22",
      text: "Kept in history · removed from lists.",
      linkLabel: "View reversal",
      linkTransactionId: "reversal-id",
      linkOccurredAt: new Date("2026-11-22T00:00:00Z"),
    });
    expect(originalView.lines[0]).toMatchObject({
      label: "Cash pays",
      icon: "bank",
      value: "−₱1,250.00",
    });
    expect(originalView.lines[1]).toMatchObject({
      label: "Groceries receives",
      icon: "receipt",
      value: "+₱1,250.00",
    });
    expect(originalView.lines[2]).toMatchObject({
      kind: "type",
      value: "Expense",
    });
    expect(originalView.reverseAction).toEqual({
      kind: "disabled",
      label: "Already reversed",
    });

    const reversal = new Transaction({
      id: "reversal-id",
      amount: "0",
      type: TransactionType.Income,
      accountId: "",
      categoryId: "",
      description: "Weekly groceries",
      occurredAt: new Date("2026-11-22T00:00:00Z"),
      createdAt: new Date("2026-11-22T00:00:00Z"),
      updatedAt: new Date("2026-11-22T00:00:00Z"),
      postings: [
        { accountId: "cash-id", amount: "1250.00", account: cash },
        { accountId: "groceries-id", amount: "-1250.00", account: groceries },
      ],
      reversesTransactionId: "original-id",
      reversesOccurredAt: new Date("2026-11-20T00:00:00Z"),
    });
    const reversalView = buildDetailView(reversal, []);

    expect(reversalView.dateTypeLabel).toBe("Nov 22 · Reversal");
    expect(reversalView.amountLabel).toBe("+₱1,250.00");
    expect(reversalView.lines.slice(0, 2)).toMatchObject([
      { label: "Cash receives", icon: "bank", value: "+₱1,250.00" },
      { label: "Groceries pays", icon: "receipt", value: "−₱1,250.00" },
    ]);
    expect(reversalView.lines[2]).toMatchObject({
      kind: "type",
      value: "Reversal",
    });
    expect(reversalView.explanation).toBe(
      "Cash receives ₱1,250.00. Groceries pays it back.",
    );
    expect(reversalView.notice).toEqual({
      ariaLabel: "Reversal of an earlier entry",
      title: "Reversal of Nov 20",
      text: "Linked to the original entry.",
      linkLabel: "View original",
      linkTransactionId: "original-id",
      linkOccurredAt: new Date("2026-11-20T00:00:00Z"),
    });
    expect(reversalView.reverseAction).toEqual({ kind: "none" });
  });

  it("falls back to Deleted account when posting metadata is absent and accounts are empty", () => {
    const transaction = new Transaction({
      id: "txn-deleted",
      amount: "-100.00",
      type: TransactionType.Expense,
      accountId: "",
      categoryId: "",
      description: "Rice",
      occurredAt: new Date("2026-11-21T00:00:00Z"),
      createdAt: new Date("2026-11-21T00:00:00Z"),
      updatedAt: new Date("2026-11-21T00:00:00Z"),
      postings: [
        { accountId: "gone-cash", amount: "-100.00" },
        { accountId: "gone-groceries", amount: "100.00" },
      ],
    });

    const view = buildDetailView(transaction, []);

    expect(view.lines[0]).toMatchObject({
      label: "Deleted account pays",
      icon: undefined,
    });
    expect(view.lines[1]).toMatchObject({
      label: "Deleted account receives",
      icon: undefined,
    });
  });

  it("falls back cleanly for legacy transactions without postings", () => {
    const transaction = transactionById(
      mockTransactions(),
      "mock-txn-groceries",
    );
    const legacy = { ...transaction, postings: undefined };
    const view = buildDetailView(legacy, mockAccounts());

    expect(view.lines.map((line) => line.label)).toEqual(["Cash pays", "Type"]);
    expect(view.explanation).toBe("Money out of Cash.");
  });

  it("formats detail dates, notices and reversed labels in the local timezone", () => {
    const originalTimeZone = process.env.TZ;
    process.env.TZ = "Asia/Manila";
    try {
      const original = new Transaction({
        id: "txn-manila",
        amount: "850.00",
        type: TransactionType.Expense,
        accountId: "qa-cash",
        categoryId: "",
        description: "QA Split dinner",
        occurredAt: new Date("2026-11-19T23:41:00Z"),
        createdAt: new Date("2026-11-19T23:41:00Z"),
        updatedAt: new Date("2026-11-21T23:50:00Z"),
        display: {
          displayAmount: "-850.00",
          displayAccountId: "qa-cash",
          displayKind: "split",
          displayAccountCount: 3,
          displayAccount: {
            id: "qa-cash",
            name: "QA Cash",
            type: "asset",
            icon: "cash",
          },
        },
        postings: [
          {
            accountId: "qa-cash",
            amount: "-850.00",
            account: {
              id: "qa-cash",
              name: "QA Cash",
              type: "asset",
              icon: "cash",
            },
          },
          {
            accountId: "qa-groceries",
            amount: "600.00",
            account: {
              id: "qa-groceries",
              name: "QA Groceries",
              type: "expense",
              icon: "basket",
            },
          },
          {
            accountId: "qa-transport",
            amount: "250.00",
            account: {
              id: "qa-transport",
              name: "QA Transport",
              type: "expense",
              icon: "bus",
            },
          },
        ],
        reversedAt: new Date("2026-11-21T23:50:00Z"),
        reversedByTransactionId: "txn-reversal",
        reversedByOccurredAt: new Date("2026-11-21T23:50:00Z"),
      });

      const originalView = buildDetailView(original, []);

      expect(originalView.dateTypeLabel).toBe("Nov 20 · Split");
      expect(originalView.notice?.title).toBe("Reversed Nov 22");
      expect(originalView.heroAriaLabel).toBe(
        "QA Split dinner, November 20, split, reversed November 22",
      );

      const reversal = new Transaction({
        id: "txn-reversal",
        amount: "850.00",
        type: TransactionType.Income,
        accountId: "qa-cash",
        categoryId: "",
        description: "QA Split dinner",
        occurredAt: new Date("2026-11-21T23:50:00Z"),
        createdAt: new Date("2026-11-21T23:50:00Z"),
        updatedAt: new Date("2026-11-21T23:50:00Z"),
        reversesTransactionId: "txn-manila",
        reversesOccurredAt: new Date("2026-11-19T23:41:00Z"),
      });
      const reversalView = buildDetailView(reversal, []);

      expect(reversalView.dateTypeLabel).toBe("Nov 22 · Reversal");
      expect(reversalView.notice?.title).toBe("Reversal of Nov 20");
      expect(reversalView.heroAriaLabel).toBe(
        "QA Split dinner reversal, November 22",
      );
    } finally {
      if (originalTimeZone === undefined) delete process.env.TZ;
      else process.env.TZ = originalTimeZone;
    }
  });
});
