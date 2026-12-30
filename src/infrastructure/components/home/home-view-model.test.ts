import { describe, expect, it } from "vitest";
import { AccountBalance, Transaction } from "@/domain/entities";
import { TransactionType } from "@/domain/value-objects";
import {
  mockAccounts,
  mockTransactions,
} from "@/infrastructure/adapters/mock/seed";
import { buildHomeView } from "./home-view-model";

describe("home view model", () => {
  it("builds guide 02's hero and newest three activity rows from the mock seed", () => {
    const view = buildHomeView(mockAccounts(), mockTransactions());

    expect(view.monthLabel).toBe("November 2026");
    expect(view.firstRun).toBe(false);
    expect(view.hero).toEqual({
      accountName: "Cash",
      typeLabel: "Asset",
      balanceLabel: "₱6,500.00",
      contextLabel: "4 accounts · 3 types",
    });
    expect(
      view.recentActivity.map((row) => ({
        title: row.title,
        meta: row.metaLabel,
        icon: row.icon,
        amount: row.amountLabel,
        incoming: row.incoming,
      })),
    ).toEqual([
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
    ]);
  });

  it("builds the first-run view with no hero or rows when accounts and activity are empty", () => {
    const view = buildHomeView([], [], new Date("2026-11-20T00:00:00Z"));

    expect(view.monthLabel).toBe("November 2026");
    expect(view.firstRun).toBe(true);
    expect(view.hero).toBeNull();
    expect(view.recentActivity).toEqual([]);
  });

  it("uses live dashboard account balances and types for the hero context", () => {
    const now = new Date("2026-12-01T00:00:00Z");
    const view = buildHomeView(
      [
        new AccountBalance({
          id: "bank-1",
          name: "Bank",
          type: "asset",
          icon: "bank",
          balance: "2500.00",
        }),
        new AccountBalance({
          id: "card-1",
          name: "Card",
          type: "liability",
          icon: "card",
          balance: "-1250.00",
        }),
        new AccountBalance({
          id: "groceries-1",
          name: "Mystery",
          type: "expense",
          balance: "40.00",
        }),
      ],
      [],
      now,
    );

    expect(view.firstRun).toBe(false);
    expect(view.hero).toEqual({
      accountName: "Bank",
      typeLabel: "Asset",
      balanceLabel: "₱2,500.00",
      contextLabel: "3 accounts · 3 types",
    });
    expect(view.monthLabel).toBe("December 2026");
  });

  it("treats an empty dashboard as first run when there are no transactions", () => {
    const view = buildHomeView([], [], new Date("2026-12-01T00:00:00Z"));

    expect(view.firstRun).toBe(true);
    expect(view.hero).toBeNull();
  });

  it("shows the normal hero after the first account exists even with no activity", () => {
    const [cash] = mockAccounts();
    const view = buildHomeView([cash], []);

    expect(view.firstRun).toBe(false);
    expect(view.hero).toEqual({
      accountName: "Cash",
      typeLabel: "Asset",
      balanceLabel: "₱6,500.00",
      contextLabel: "1 account · 1 type",
    });
    expect(view.recentActivity).toEqual([]);
  });

  it("uses L2 display_account metadata for tombstoned accounts instead of Deleted", () => {
    const transaction = new Transaction({
      id: "txn-split",
      amount: "850.00",
      type: TransactionType.Expense,
      accountId: "deleted-cash",
      categoryId: "",
      description: "QA Split dinner",
      occurredAt: new Date("2026-11-20T04:00:00Z"),
      createdAt: new Date("2026-11-20T04:00:00Z"),
      updatedAt: new Date("2026-11-20T04:00:00Z"),
      display: {
        displayAmount: "-850.00",
        displayAccountId: "deleted-cash",
        displayKind: "split",
        displayAccountCount: 3,
        displayAccount: {
          id: "deleted-cash",
          name: "QA Cash",
          type: "asset",
          icon: "cash",
        },
      },
    });
    const staleAccount = new AccountBalance({
      id: "deleted-cash",
      name: "Old name",
      type: "asset",
      icon: "wallet",
      balance: "0",
    });

    const view = buildHomeView([staleAccount], [transaction]);

    expect(view.recentActivity[0]).toMatchObject({
      title: "QA Split dinner",
      metaLabel: "Nov 20 · QA Cash",
      accountName: "QA Cash",
      icon: "cash",
    });
  });

  it("uses type-default icons for display_account metadata without an icon override", () => {
    const transaction = new Transaction({
      id: "txn-expense",
      amount: "100.00",
      type: TransactionType.Expense,
      accountId: "deleted-expense",
      categoryId: "",
      description: "Rice",
      occurredAt: new Date("2026-11-20T04:00:00Z"),
      createdAt: new Date("2026-11-20T04:00:00Z"),
      updatedAt: new Date("2026-11-20T04:00:00Z"),
      display: {
        displayAmount: "-100.00",
        displayAccountId: "deleted-expense",
        displayKind: "expense",
        displayAccountCount: 2,
        displayAccount: {
          id: "deleted-expense",
          name: "Groceries",
          type: "expense",
        },
      },
    });

    const view = buildHomeView([], [transaction]);

    expect(view.recentActivity[0]).toMatchObject({
      metaLabel: "Nov 20 · Groceries",
      icon: "receipt",
    });
  });

  it("falls back to plain Deleted account only when metadata and live account are missing", () => {
    const transaction = new Transaction({
      id: "txn-gone",
      amount: "100.00",
      type: TransactionType.Expense,
      accountId: "gone",
      categoryId: "",
      description: "Rice",
      occurredAt: new Date("2026-11-20T04:00:00Z"),
      createdAt: new Date("2026-11-20T04:00:00Z"),
      updatedAt: new Date("2026-11-20T04:00:00Z"),
    });

    const view = buildHomeView([], [transaction]);

    expect(view.recentActivity[0]).toMatchObject({
      metaLabel: "Nov 20 · Deleted account",
      accountName: "Deleted account",
      icon: "wallet",
    });
    expect(view.recentActivity[0]?.metaLabel).not.toMatch(/· Deleted$/);
  });

  it("formats recent activity and month labels in the local timezone", () => {
    const originalTimeZone = process.env.TZ;
    process.env.TZ = "Asia/Manila";
    try {
      const transaction = new Transaction({
        id: "txn-manila",
        amount: "850.00",
        type: TransactionType.Expense,
        accountId: "mock-cash",
        categoryId: "",
        description: "QA Split dinner",
        occurredAt: new Date("2026-11-19T23:41:00Z"),
        createdAt: new Date("2026-11-19T23:41:00Z"),
        updatedAt: new Date("2026-11-19T23:41:00Z"),
        display: {
          displayAmount: "-850.00",
          displayAccountId: "mock-cash",
          displayKind: "split",
          displayAccountCount: 3,
          displayAccount: {
            id: "mock-cash",
            name: "QA Cash",
            type: "asset",
            icon: "cash",
          },
        },
      });

      const view = buildHomeView(mockAccounts(), [transaction]);

      expect(view.monthLabel).toBe("November 2026");
      expect(view.recentActivity[0]?.metaLabel).toBe("Nov 20 · QA Cash");

      const monthBoundary = buildHomeView(mockAccounts(), [
        new Transaction({
          ...transaction,
          id: "txn-dec",
          occurredAt: new Date("2026-11-30T23:41:00Z"),
        }),
      ]);
      expect(monthBoundary.monthLabel).toBe("December 2026");
      expect(monthBoundary.recentActivity[0]?.metaLabel).toBe(
        "Dec 1 · QA Cash",
      );
    } finally {
      if (originalTimeZone === undefined) delete process.env.TZ;
      else process.env.TZ = originalTimeZone;
    }
  });

  it("formats the hero balance with two decimals and a leading minus sign", () => {
    const now = new Date("2026-12-01T00:00:00Z");
    const negative = buildHomeView(
      [
        new AccountBalance({
          id: "bank-1",
          name: "Bank",
          type: "asset",
          icon: "bank",
          balance: "-322",
        }),
      ],
      [],
      now,
    );
    expect(negative.hero?.balanceLabel).toBe("−₱322.00");

    const positiveDecimal = buildHomeView(
      [
        new AccountBalance({
          id: "cash-1",
          name: "Cash",
          type: "asset",
          icon: "cash",
          balance: "4678.5",
        }),
      ],
      [],
      now,
    );
    expect(positiveDecimal.hero?.balanceLabel).toBe("₱4,678.50");

    const positiveWhole = buildHomeView(
      [
        new AccountBalance({
          id: "cash-1",
          name: "Cash",
          type: "asset",
          icon: "cash",
          balance: "6500",
        }),
      ],
      [],
      now,
    );
    expect(positiveWhole.hero?.balanceLabel).toBe("₱6,500.00");
  });
});
