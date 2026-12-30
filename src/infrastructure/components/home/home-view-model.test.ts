import { describe, expect, it } from "vitest";
import {
  mockAccounts,
  mockTransactions,
} from "@/infrastructure/adapters/mock/seed";
import { buildHomeView } from "./home-view-model";

describe("home view model", () => {
  it("builds guide 02's hero and newest three activity rows from the mock seed", () => {
    const view = buildHomeView(mockAccounts(), mockTransactions());

    expect(view.monthLabel).toBe("November 2026");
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
});
