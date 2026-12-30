import { describe, expect, it } from "vitest";
import {
  Account,
  AccountBalance,
  AccountStatementEntry,
} from "@/domain/entities";
import { mockAccountActivityCopy } from "@/infrastructure/adapters/mock/account-activity";
import {
  mockAccounts,
  mockTransactions,
} from "@/infrastructure/adapters/mock/seed";
import {
  accountIconKeyFor,
  resolveAccountIconKey,
} from "../ui/account-icon-key";
import {
  accountGroupsForFilter,
  accountPreviewFor,
  buildAccountActivityCopy,
  buildBrowseAccountsView,
  buildStatementActivityCopy,
  toStatementActivityEntryView,
  changeAccountsFilter,
  closeAccountPreview,
  INITIAL_ACCOUNTS_VIEW_STATE,
  selectAccountPreview,
  shouldDismissAccountPreviewOnFocusLeave,
  shouldDismissAccountPreviewOnKey,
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

  it("closes the preview on escape, blur/focus leave, and explicit close", () => {
    const selected = selectAccountPreview(
      INITIAL_ACCOUNTS_VIEW_STATE,
      "mock-cash",
    );

    expect(shouldDismissAccountPreviewOnKey("mock-cash", "Escape")).toBe(true);
    expect(shouldDismissAccountPreviewOnKey("mock-cash", "Enter")).toBe(false);
    expect(shouldDismissAccountPreviewOnKey(null, "Escape")).toBe(false);

    expect(shouldDismissAccountPreviewOnFocusLeave("mock-cash", false)).toBe(
      true,
    );
    expect(shouldDismissAccountPreviewOnFocusLeave("mock-cash", true)).toBe(
      false,
    );
    expect(shouldDismissAccountPreviewOnFocusLeave(null, false)).toBe(false);

    expect(closeAccountPreview(selected)).toEqual(INITIAL_ACCOUNTS_VIEW_STATE);
  });

  it("derives the guide 13 recent activity line from live entries with fallback copy", () => {
    const transactions = mockTransactions();
    const cashEntries = transactions.filter(
      (entry) => entry.accountId === "mock-cash",
    );
    const salaryEntries = transactions.filter(
      (entry) => entry.accountId === "mock-salary",
    );

    expect(buildAccountActivityCopy(cashEntries)).toBe(
      "Weekly groceries · Bus fare · Nov 12 split",
    );
    expect(buildAccountActivityCopy(salaryEntries)).toBe("Payday · Nov 18");
    expect(buildAccountActivityCopy([], "Fixture fallback")).toBe(
      "Fixture fallback",
    );
    expect(
      buildAccountActivityCopy(
        transactions.filter((entry) => entry.accountId === "mock-groceries"),
        mockAccountActivityCopy()["mock-groceries"],
      ),
    ).toBe("Weekly groceries · Nov 20 · Nov 12 split");
  });

  it("maps L3 statement entries with account metadata and type-default icons", () => {
    const at = new Date("2026-11-20T01:41:00Z");
    const entry = new AccountStatementEntry({
      id: "entry-1",
      transactionId: "txn-1",
      accountId: "bank-id",
      amount: "-1250.00",
      description: "Weekly groceries",
      occurredAt: at,
      account: {
        id: "bank-id",
        name: "Bank",
        type: "asset",
        icon: undefined,
      },
    });

    expect(toStatementActivityEntryView(entry)).toMatchObject({
      id: "entry-1",
      transactionId: "txn-1",
      description: "Weekly groceries",
      occurredAt: at,
      amount: "-1250.00",
      incoming: false,
      accountName: "Bank",
      icon: "wallet",
    });

    const override = new AccountStatementEntry({
      ...entry,
      id: "entry-2",
      amount: "120.00",
      account: {
        id: "bank-id",
        name: "Bank",
        type: "asset",
        icon: "bank",
      },
    });
    expect(toStatementActivityEntryView(override)).toMatchObject({
      incoming: true,
      accountName: "Bank",
      icon: "bank",
    });

    const missingMetadata = new AccountStatementEntry({
      ...entry,
      id: "entry-3",
      accountId: "deleted-id",
      account: undefined,
    });
    expect(toStatementActivityEntryView(missingMetadata)).toMatchObject({
      accountName: "Deleted account",
      icon: "wallet",
    });
  });

  it("derives account preview recent activity from L3 statement entries with fixture fallback", () => {
    const entries = [
      new AccountStatementEntry({
        id: "entry-1",
        transactionId: "txn-1",
        accountId: "mock-cash",
        amount: "-1250.00",
        description: "Weekly groceries",
        occurredAt: new Date("2026-11-20T00:00:00Z"),
        account: {
          id: "mock-cash",
          name: "Cash",
          type: "asset",
          icon: "cash",
        },
      }),
      new AccountStatementEntry({
        id: "entry-2",
        transactionId: "txn-2",
        accountId: "mock-cash",
        amount: "8000.00",
        description: "Payday",
        occurredAt: new Date("2026-11-18T00:00:00Z"),
        account: {
          id: "mock-cash",
          name: "Cash",
          type: "asset",
          icon: "cash",
        },
      }),
      new AccountStatementEntry({
        id: "entry-3",
        transactionId: "txn-3",
        accountId: "mock-cash",
        amount: "-250.00",
        description: "Bus fare",
        occurredAt: new Date("2026-11-15T00:00:00Z"),
        account: {
          id: "mock-cash",
          name: "Cash",
          type: "asset",
          icon: "cash",
        },
      }),
    ];

    expect(
      buildStatementActivityCopy(
        entries,
        mockAccountActivityCopy()["mock-cash"],
      ),
    ).toBe("Weekly groceries · Payday · Bus fare");

    const single = [
      new AccountStatementEntry({
        id: "entry-salary",
        transactionId: "txn-payday",
        accountId: "mock-salary",
        amount: "-8000.00",
        description: "Payday",
        occurredAt: new Date("2026-11-18T00:00:00Z"),
        account: {
          id: "mock-salary",
          name: "Salary",
          type: "income",
          icon: "briefcase",
        },
      }),
    ];
    expect(buildStatementActivityCopy(single)).toBe("Payday · Nov 18");
    expect(buildStatementActivityCopy([], "Fixture fallback")).toBe(
      "Fixture fallback",
    );

    const view = buildBrowseAccountsView(mockAccounts(), {
      "mock-cash": buildStatementActivityCopy(
        entries,
        mockAccountActivityCopy()["mock-cash"],
      ),
    });
    const cash = view.groups
      .flatMap((group) => group.rows)
      .find((row) => row.id === "mock-cash");
    expect(cash?.activityCopy).toBe("Weekly groceries · Payday · Bus fare");
  });

  it("resolves the preview account and a plain deleted fallback", () => {
    const view = buildBrowseAccountsView(
      mockAccounts(),
      mockAccountActivityCopy(),
    );

    expect(accountPreviewFor(view.groups, null)).toBeNull();
    const preview = accountPreviewFor(view.groups, "mock-cash");
    expect(preview?.kind).toBe("account");
    if (preview?.kind === "account") {
      expect(preview.row.name).toBe("Cash");
      expect(preview.row.typeLabel).toBe("Asset");
      expect(preview.row.activityCopy).toBe(
        "Weekly groceries · Bus fare · Nov 12 split",
      );
    }

    expect(accountPreviewFor(view.groups, "mock-missing")).toEqual({
      kind: "deleted",
    });

    const blankAccount = new Account({
      id: "mock-blank",
      name: "   ",
      balance: "0",
      type: "asset",
      createdAt: new Date("2026-11-01T00:00:00Z"),
      updatedAt: new Date("2026-11-01T00:00:00Z"),
    });
    const blankView = buildBrowseAccountsView([blankAccount]);
    expect(accountPreviewFor(blankView.groups, "mock-blank")).toEqual({
      kind: "deleted",
    });
  });

  it("prefers account type/icon metadata and falls back to type defaults", () => {
    const at = new Date("2026-11-01T00:00:00Z");
    const accounts = [
      new Account({
        id: "bank",
        name: "Bank",
        balance: "100",
        type: "asset",
        icon: "bank",
        createdAt: at,
        updatedAt: at,
      }),
      new Account({
        id: "mystery-income",
        name: "Mystery",
        balance: "200",
        type: "income",
        icon: "",
        createdAt: at,
        updatedAt: at,
      }),
      new Account({
        id: "cash-typed",
        name: "Cash",
        balance: "50",
        type: "asset",
        createdAt: at,
        updatedAt: at,
      }),
    ];
    const view = buildBrowseAccountsView(accounts);
    const rows = Object.fromEntries(
      view.groups.flatMap((group) => group.rows).map((row) => [row.id, row]),
    );

    expect(rows.bank).toMatchObject({
      name: "Bank",
      type: "asset",
      typeLabel: "Asset",
      icon: "bank",
    });
    expect(rows["mystery-income"]).toMatchObject({
      name: "Mystery",
      type: "income",
      typeLabel: "Income",
      icon: "briefcase",
      incoming: true,
      amountLabel: "+₱200.00",
    });
    expect(rows["cash-typed"]).toMatchObject({
      name: "Cash",
      type: "asset",
      typeLabel: "Asset",
      icon: "wallet",
    });
  });

  it("uses live dashboard balances for rows and the inline preview instead of A2 balances", () => {
    const at = new Date("2026-11-01T00:00:00Z");
    const accounts = [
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
        id: "qa-salary",
        name: "QA Salary",
        balance: "0",
        type: "income",
        icon: "briefcase",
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
    ];
    const dashboard = [
      new AccountBalance({
        id: "qa-cash",
        name: "QA Cash",
        balance: "3828.50",
        type: "asset",
        icon: "cash",
      }),
      new AccountBalance({
        id: "qa-salary",
        name: "QA Salary",
        balance: "-5000.00",
        type: "income",
        icon: "briefcase",
      }),
      new AccountBalance({
        id: "qa-groceries",
        name: "QA Groceries",
        balance: "921.50",
        type: "expense",
        icon: "basket",
      }),
    ];

    const view = buildBrowseAccountsView(
      accounts,
      { "qa-cash": "QA Split dinner · Nov 20" },
      dashboard,
    );
    const rows = Object.fromEntries(
      view.groups.flatMap((group) => group.rows).map((row) => [row.id, row]),
    );

    expect(rows["qa-cash"]).toMatchObject({
      amountLabel: "₱3,828.50",
      incoming: false,
      spentLabel: false,
      activityCopy: "QA Split dinner · Nov 20",
    });
    expect(rows["qa-salary"]).toMatchObject({
      amountLabel: "+₱5,000.00",
      incoming: true,
    });
    expect(rows["qa-groceries"]).toMatchObject({
      amountLabel: "₱921.50",
      spentLabel: true,
    });

    const preview = accountPreviewFor(view.groups, "qa-cash");
    expect(preview?.kind).toBe("account");
    if (preview?.kind === "account") {
      expect(preview.row.amountLabel).toBe("₱3,828.50");
      expect(preview.row.name).toBe("QA Cash");
    }
  });

  it("keeps the minus sign for negative asset balances in rows and preview", () => {
    const at = new Date("2026-11-01T00:00:00Z");
    const accounts = [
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
        id: "qa-salary",
        name: "QA Salary",
        balance: "0",
        type: "income",
        icon: "briefcase",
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
        id: "qa-credit",
        name: "QA Credit",
        balance: "0",
        type: "expense",
        icon: "receipt",
        createdAt: at,
        updatedAt: at,
      }),
    ];
    const dashboard = [
      new AccountBalance({
        id: "qa-cash",
        name: "QA Cash",
        balance: "-321.50",
        type: "asset",
        icon: "cash",
      }),
      new AccountBalance({
        id: "qa-salary",
        name: "QA Salary",
        balance: "8000.00",
        type: "income",
        icon: "briefcase",
      }),
      new AccountBalance({
        id: "qa-groceries",
        name: "QA Groceries",
        balance: "1250.00",
        type: "expense",
        icon: "basket",
      }),
      new AccountBalance({
        id: "qa-credit",
        name: "QA Credit",
        balance: "-50.00",
        type: "expense",
        icon: "receipt",
      }),
    ];

    const view = buildBrowseAccountsView(accounts, {}, dashboard);
    const rows = Object.fromEntries(
      view.groups.flatMap((group) => group.rows).map((row) => [row.id, row]),
    );

    expect(rows["qa-cash"]).toMatchObject({
      amountLabel: "−₱321.50",
      incoming: false,
      spentLabel: false,
    });
    expect(rows["qa-salary"]).toMatchObject({
      amountLabel: "+₱8,000.00",
      incoming: true,
      spentLabel: false,
    });
    expect(rows["qa-groceries"]).toMatchObject({
      amountLabel: "₱1,250.00",
      incoming: false,
      spentLabel: true,
    });
    expect(rows["qa-credit"]).toMatchObject({
      amountLabel: "−₱50.00",
      incoming: false,
      spentLabel: true,
    });

    const preview = accountPreviewFor(view.groups, "qa-cash");
    expect(preview?.kind).toBe("account");
    if (preview?.kind === "account") {
      expect(preview.row.amountLabel).toBe("−₱321.50");
    }
  });

  it("shows a placeholder instead of 0.00 when a live balance is missing", () => {
    const at = new Date("2026-11-01T00:00:00Z");
    const account = new Account({
      id: "qa-cash",
      name: "QA Cash",
      balance: "0",
      type: "asset",
      createdAt: at,
      updatedAt: at,
    });
    const view = buildBrowseAccountsView([account], {}, []);
    const row = view.groups[0]?.rows[0];

    expect(row).toMatchObject({
      amountLabel: "—",
      incoming: false,
      spentLabel: false,
    });
    expect(row?.amountLabel).not.toContain("₱0.00");
  });

  it("formats statement activity dates in the local timezone", () => {
    const originalTimeZone = process.env.TZ;
    process.env.TZ = "Asia/Manila";
    try {
      const entry = new AccountStatementEntry({
        id: "entry-1",
        transactionId: "txn-1",
        accountId: "qa-groceries",
        amount: "-850.00",
        description: "QA Split dinner",
        occurredAt: new Date("2026-11-19T23:41:00Z"),
        account: {
          id: "qa-groceries",
          name: "QA Groceries",
          type: "expense",
          icon: "basket",
        },
      });

      expect(buildStatementActivityCopy([entry])).toBe(
        "QA Split dinner · Nov 20",
      );
    } finally {
      if (originalTimeZone === undefined) delete process.env.TZ;
      else process.env.TZ = originalTimeZone;
    }
  });
});
