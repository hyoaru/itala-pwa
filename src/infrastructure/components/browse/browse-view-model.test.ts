import { describe, expect, it } from "vitest";
import type { ReversedTransactionRow } from "@/domain/entities";
import { Transaction } from "@/domain/entities";
import { TransactionType } from "@/domain/value-objects";
import {
  mockAccounts,
  mockTransactions,
} from "@/infrastructure/adapters/mock/seed";
import { buildBrowseView } from "./browse-view-model";

const pickRows = (
  rows: ReturnType<typeof buildBrowseView>["rowsByFilter"]["all"],
) =>
  rows.map((row) => ({
    title: row.title,
    meta: row.metaLabel,
    icon: row.icon,
    amount: row.amountLabel,
    incoming: row.incoming,
  }));

const reversedRows = (): ReversedTransactionRow[] => [
  {
    id: "mock-reversed-groceries",
    transactionId: "mock-reversed-groceries",
    description: "Weekly groceries",
    occurredAt: new Date("2026-11-20T00:00:00Z"),
    displayAmount: "-1250.00",
    displayAccountId: "mock-cash",
    displayAccount: {
      id: "mock-cash",
      name: "Cash",
      type: "asset",
      icon: "cash",
    },
    displayKind: "expense",
    displayAccountCount: 2,
    rowType: "original",
    reversedByTransactionId: "mock-reversed-groceries-reversal",
    reversedByOccurredAt: new Date("2026-11-22T00:00:00Z"),
  },
  {
    id: "mock-reversed-groceries-reversal",
    transactionId: "mock-reversed-groceries-reversal",
    description: "Weekly groceries",
    occurredAt: new Date("2026-11-22T00:00:00Z"),
    displayAmount: "1250.00",
    displayAccountId: "mock-cash",
    displayAccount: {
      id: "mock-cash",
      name: "Cash",
      type: "asset",
      icon: "cash",
    },
    displayKind: "reversal",
    displayAccountCount: 2,
    rowType: "reversal",
    reversesTransactionId: "mock-reversed-groceries",
    reversesOccurredAt: new Date("2026-11-20T00:00:00Z"),
  },
];

describe("browse view model", () => {
  it("builds guide 05's newest-first November rows with display account icons", () => {
    const view = buildBrowseView(
      mockAccounts(),
      mockTransactions(),
      reversedRows(),
    );

    expect(view.monthLabel).toBe("November 2026");
    expect(view.monthName).toBe("NOVEMBER");
    expect(pickRows(view.rowsByFilter.all)).toEqual([
      {
        title: "Weekly groceries",
        meta: "Nov 20 · Cash",
        icon: "cash",
        amount: "−₱1,250.00",
        incoming: false,
      },
      {
        title: "Payday",
        meta: "Nov 18 · Salary",
        icon: "briefcase",
        amount: "+₱8,000.00",
        incoming: true,
      },
      {
        title: "Bus fare",
        meta: "Nov 15 · Cash",
        icon: "cash",
        amount: "−₱250.00",
        incoming: false,
      },
      {
        title: "Split",
        meta: "Nov 12 · split across 3",
        icon: "cash",
        amount: "−₱850.00",
        incoming: false,
      },
    ]);
  });

  it("filters All, Money out, Money in, and Splits from summary display fields", () => {
    const view = buildBrowseView(
      mockAccounts(),
      mockTransactions(),
      reversedRows(),
    );

    expect(view.rowsByFilter.out.map((row) => row.title)).toEqual([
      "Weekly groceries",
      "Bus fare",
    ]);
    expect(view.rowsByFilter.in.map((row) => row.title)).toEqual(["Payday"]);
    expect(view.rowsByFilter.splits.map((row) => row.title)).toEqual(["Split"]);
  });

  it("renders reversed originals and reversals only in the Reversed view from link timestamps", () => {
    const view = buildBrowseView(
      mockAccounts(),
      mockTransactions(),
      reversedRows(),
    );

    expect(pickRows(view.rowsByFilter.reversed)).toEqual([
      {
        title: "Weekly groceries",
        meta: "Nov 20 · Cash · Reversed Nov 22",
        icon: "cash",
        amount: "−₱1,250.00",
        incoming: false,
      },
      {
        title: "Weekly groceries",
        meta: "Nov 22 · Cash · Reversal of Nov 20",
        icon: "cash",
        amount: "+₱1,250.00",
        incoming: true,
      },
    ]);

    const reversedIds = new Set(
      view.rowsByFilter.reversed.map((row) => row.id),
    );
    for (const filter of ["all", "out", "in", "splits"] as const) {
      for (const row of view.rowsByFilter[filter]) {
        expect(reversedIds.has(row.id)).toBe(false);
      }
    }
  });

  it("uses backend display_account metadata with type defaults and Deleted account fallback", () => {
    const transaction = new Transaction({
      id: "txn-1",
      amount: "-100.00",
      type: TransactionType.Expense,
      accountId: "expense-id",
      categoryId: "",
      description: "Rice",
      occurredAt: new Date("2026-11-21T00:00:00Z"),
      createdAt: new Date("2026-11-21T00:00:00Z"),
      updatedAt: new Date("2026-11-21T00:00:00Z"),
      display: {
        displayAmount: "-100.00",
        displayAccountId: "expense-id",
        displayKind: "expense",
        displayAccountCount: 2,
        displayAccount: {
          id: "expense-id",
          name: "Groceries",
          type: "expense",
        },
      },
    });
    const deletedRow: ReversedTransactionRow = {
      ...reversedRows()[0],
      id: "txn-deleted",
      transactionId: "txn-deleted",
      displayAccountId: "deleted-id",
      displayAccount: undefined,
    };

    const view = buildBrowseView([], [transaction], [deletedRow]);

    expect(view.rowsByFilter.all[0]).toMatchObject({
      title: "Rice",
      metaLabel: "Nov 21 · Groceries",
      icon: "receipt",
    });
    expect(view.rowsByFilter.reversed[0]).toMatchObject({
      metaLabel: "Nov 20 · Deleted account · Reversed Nov 22",
      icon: "wallet",
    });
  });

  it("keeps all views empty when there is no activity or reversed history", () => {
    const empty = buildBrowseView([], [], []);

    expect(empty.monthLabel).toBeTruthy();
    for (const rows of Object.values(empty.rowsByFilter)) {
      expect(rows).toEqual([]);
    }
  });

  it("formats activity and reversed meta dates in the local timezone", () => {
    const originalTimeZone = process.env.TZ;
    process.env.TZ = "Asia/Manila";
    try {
      const transaction = new Transaction({
        id: "txn-manila",
        amount: "850.00",
        type: TransactionType.Expense,
        accountId: "qa-cash",
        categoryId: "",
        description: "QA Split dinner",
        occurredAt: new Date("2026-11-19T23:41:00Z"),
        createdAt: new Date("2026-11-19T23:41:00Z"),
        updatedAt: new Date("2026-11-19T23:41:00Z"),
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
      });
      const reversed: ReversedTransactionRow = {
        id: "txn-manila",
        transactionId: "txn-manila",
        description: "QA Split dinner",
        occurredAt: new Date("2026-11-19T23:41:00Z"),
        displayAmount: "-850.00",
        displayAccountId: "qa-cash",
        displayAccount: {
          id: "qa-cash",
          name: "QA Cash",
          type: "asset",
          icon: "cash",
        },
        displayKind: "split",
        displayAccountCount: 3,
        rowType: "original",
        reversedByTransactionId: "txn-reversal",
        reversedByOccurredAt: new Date("2026-11-21T23:50:00Z"),
      };

      const view = buildBrowseView([], [transaction], [reversed]);

      expect(view.monthLabel).toBe("November 2026");
      expect(view.rowsByFilter.all[0]?.metaLabel).toBe(
        "Nov 20 · split across 3",
      );
      expect(view.rowsByFilter.reversed[0]?.metaLabel).toBe(
        "Nov 20 · QA Cash · Reversed Nov 22",
      );
    } finally {
      if (originalTimeZone === undefined) delete process.env.TZ;
      else process.env.TZ = originalTimeZone;
    }
  });
});
