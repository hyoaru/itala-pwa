import { describe, expect, it } from "vitest";
import { mockAccountActivityCopy } from "@/infrastructure/adapters/mock/account-activity";
import { mockAccounts } from "@/infrastructure/adapters/mock/seed";
import {
  accountIconKeyFor,
  resolveAccountIconKey,
} from "../ui/account-icon-key";
import {
  accountGroupsForFilter,
  buildBrowseAccountsView,
  changeAccountsFilter,
  INITIAL_ACCOUNTS_VIEW_STATE,
  selectAccountPreview,
  toggleAccountPreview,
} from "./browse-accounts-view-model";

const pickRow = (
  row: ReturnType<
    typeof buildBrowseAccountsView
  >["groups"][number]["rows"][number],
) => ({
  name: row.name,
  type: row.type,
  typeLabel: row.typeLabel,
  icon: row.icon,
  amount: row.amountLabel,
  incoming: row.incoming,
  spent: row.spentLabel,
});

describe("browse accounts view model", () => {
  it("groups the mock accounts as ASSETS, INCOME, and EXPENSES with guide 13 rows", () => {
    const view = buildBrowseAccountsView(
      mockAccounts(),
      mockAccountActivityCopy(),
    );

    expect(
      view.groups.map((group) => ({
        type: group.type,
        heading: group.heading,
        listLabel: group.listLabel,
        rows: group.rows.map(pickRow),
      })),
    ).toEqual([
      {
        type: "asset",
        heading: "ASSETS",
        listLabel: "Asset accounts",
        rows: [
          {
            name: "Cash",
            type: "asset",
            typeLabel: "Asset",
            icon: "cash",
            amount: "₱6,500.00",
            incoming: false,
            spent: false,
          },
        ],
      },
      {
        type: "income",
        heading: "INCOME",
        listLabel: "Income accounts",
        rows: [
          {
            name: "Salary",
            type: "income",
            typeLabel: "Income",
            icon: "briefcase",
            amount: "+₱8,000.00",
            incoming: true,
            spent: false,
          },
        ],
      },
      {
        type: "expense",
        heading: "EXPENSES",
        listLabel: "Expense accounts",
        rows: [
          {
            name: "Groceries",
            type: "expense",
            typeLabel: "Expense",
            icon: "basket",
            amount: "₱1,250.00",
            incoming: false,
            spent: true,
          },
          {
            name: "Transport",
            type: "expense",
            typeLabel: "Expense",
            icon: "bus",
            amount: "₱250.00",
            incoming: false,
            spent: true,
          },
        ],
      },
    ]);
  });

  it("filters groups for All, Assets, Income, and Expenses", () => {
    const view = buildBrowseAccountsView(
      mockAccounts(),
      mockAccountActivityCopy(),
    );

    expect(
      accountGroupsForFilter(view, "all").map((group) => group.type),
    ).toEqual(["asset", "income", "expense"]);
    expect(
      accountGroupsForFilter(view, "asset").map((group) => group.type),
    ).toEqual(["asset"]);
    expect(
      accountGroupsForFilter(view, "income").map((group) => group.type),
    ).toEqual(["income"]);
    expect(
      accountGroupsForFilter(view, "expense").map((group) => group.type),
    ).toEqual(["expense"]);
  });

  it("carries guide 13 preview copy and icon for each mock account", () => {
    const view = buildBrowseAccountsView(
      mockAccounts(),
      mockAccountActivityCopy(),
    );
    const rows = view.groups.flatMap((group) => group.rows);
    const byName = Object.fromEntries(rows.map((row) => [row.name, row]));

    expect(byName.Cash.icon).toBe("cash");
    expect(byName.Cash.activityCopy).toBe(
      "Weekly groceries · Bus fare · Nov 12 split",
    );
    expect(byName.Salary.icon).toBe("briefcase");
    expect(byName.Salary.activityCopy).toBe("Payday · Nov 18");
    expect(byName.Groceries.icon).toBe("basket");
    expect(byName.Transport.icon).toBe("bus");
  });

  it("falls back to type default icons when an override is absent or empty", () => {
    expect(resolveAccountIconKey("asset")).toBe("wallet");
    expect(resolveAccountIconKey("liability")).toBe("card");
    expect(resolveAccountIconKey("income")).toBe("briefcase");
    expect(resolveAccountIconKey("expense")).toBe("receipt");
    expect(resolveAccountIconKey("expense", "")).toBe("receipt");
    expect(resolveAccountIconKey("asset", "bank")).toBe("bank");
    expect(resolveAccountIconKey("asset", "not-a-key")).toBe("wallet");

    expect(accountIconKeyFor("Cash", "asset")).toBe("cash");
    expect(accountIconKeyFor("Salary", "income")).toBe("briefcase");
    expect(accountIconKeyFor("Groceries", "expense")).toBe("basket");
    expect(accountIconKeyFor("Transport", "expense")).toBe("bus");
    expect(accountIconKeyFor("Cash", "asset", "")).toBe("wallet");
    expect(accountIconKeyFor("Wallet", "asset")).toBe("wallet");
    expect(accountIconKeyFor("Card", "liability")).toBe("card");
    expect(accountIconKeyFor("Mystery", "expense")).toBe("receipt");
  });

  it("toggles one preview at a time and clears it when the filter changes", () => {
    expect(toggleAccountPreview(null, "mock-cash")).toBe("mock-cash");
    expect(toggleAccountPreview("mock-cash", "mock-cash")).toBeNull();
    expect(toggleAccountPreview("mock-cash", "mock-salary")).toBe(
      "mock-salary",
    );

    let state = selectAccountPreview(INITIAL_ACCOUNTS_VIEW_STATE, "mock-cash");
    expect(state).toEqual({ filter: "all", selectedAccountId: "mock-cash" });
    state = selectAccountPreview(state, "mock-salary");
    expect(state.selectedAccountId).toBe("mock-salary");
    state = selectAccountPreview(state, "mock-salary");
    expect(state.selectedAccountId).toBeNull();

    state = selectAccountPreview(state, "mock-cash");
    state = changeAccountsFilter(state, "expense");
    expect(state).toEqual({ filter: "expense", selectedAccountId: null });
  });
});
