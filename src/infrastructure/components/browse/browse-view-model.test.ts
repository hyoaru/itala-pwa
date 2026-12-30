import { describe, expect, it } from "vitest";
import { mockReversedActivityPairs } from "@/infrastructure/adapters/mock/reversed-activity";
import {
  mockAccounts,
  mockTransactions,
} from "@/infrastructure/adapters/mock/seed";
import { buildBrowseView, visibleReversedPairs } from "./browse-view-model";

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

describe("browse view model", () => {
  it("builds guide 05's newest-first November rows with display account icons", () => {
    const view = buildBrowseView(
      mockAccounts(),
      mockTransactions(),
      mockReversedActivityPairs(),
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
      mockReversedActivityPairs(),
    );

    expect(view.rowsByFilter.out.map((row) => row.title)).toEqual([
      "Weekly groceries",
      "Bus fare",
    ]);
    expect(view.rowsByFilter.in.map((row) => row.title)).toEqual(["Payday"]);
    expect(view.rowsByFilter.splits.map((row) => row.title)).toEqual(["Split"]);
  });

  it("pairs reversed originals and reversals only in the Reversed view", () => {
    const view = buildBrowseView(
      mockAccounts(),
      mockTransactions(),
      mockReversedActivityPairs(),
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

  it("keeps reversed rows empty when there is no activity to pair", () => {
    const empty = buildBrowseView(
      [],
      [],
      visibleReversedPairs([], mockReversedActivityPairs()),
    );

    expect(empty.monthLabel).toBeTruthy();
    for (const rows of Object.values(empty.rowsByFilter)) {
      expect(rows).toEqual([]);
    }
  });
});
