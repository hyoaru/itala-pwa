import { describe, expect, it } from "vitest";
import { AccountBalance } from "@/domain/entities";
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
      balanceLabel: "₱6,500",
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
      balanceLabel: "₱2,500",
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
      balanceLabel: "₱6,500",
      contextLabel: "1 account · 1 type",
    });
    expect(view.recentActivity).toEqual([]);
  });
});
