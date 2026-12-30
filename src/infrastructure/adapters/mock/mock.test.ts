import { describe, expect, it } from "vitest";
import {
  AccountNotFoundError,
  AccountValidationError,
} from "@/application/ports/account-repository";
import {
  TransactionAlreadyReversedError,
  TransactionNotFoundError,
  TransactionValidationError,
} from "@/application/ports/transaction-repository";
import { MockAccountRepository } from "./account-repository";
import { MockAccountStatementRepository } from "./account-statement-repository";
import { MockDashboardRepository } from "./dashboard-repository";
import { MockCategoryRepository } from "./category-repository";
import { MockIdentityProvider } from "./identity-provider";
import { MockTransactionRepository } from "./transaction-repository";

const input = {
  description: "Weekly groceries",
  occurredAt: "2026-12-01",
  postings: [
    { accountId: "mock-cash", amount: "-1250.00" },
    { accountId: "mock-groceries", amount: "1250.00" },
  ],
  idempotencyKey: "key-1",
};

const withAccounts = () => {
  const accounts = new MockAccountRepository();
  return new MockTransactionRepository(async (id) =>
    accounts.getAccountType(id),
  );
};

describe("mock adapters", () => {
  it("starts empty for first run and shows the first saved account", async () => {
    const accounts = new MockAccountRepository([]);
    const transactions = new MockTransactionRepository(
      async (id) => accounts.getAccountType(id),
      [],
    );

    expect((await accounts.find()).items).toEqual([]);
    expect((await transactions.find()).items).toEqual([]);

    const id = await accounts.create({ name: "Cash", type: "asset" });
    expect((await accounts.find()).items.map((item) => item.id)).toEqual([id]);
    expect((await transactions.find()).items).toEqual([]);
  });

  it("seeds the reconciled sample data", async () => {
    const accounts = new MockAccountRepository();
    const page = await accounts.find();
    expect(page.items.map((item) => item.name)).toEqual([
      "Cash",
      "Groceries",
      "Transport",
      "Salary",
    ]);
    expect(page.nextCursor).toBeNull();
  });

  it("records a two-leg expense with display fields", async () => {
    const transactions = withAccounts();
    const summary = await transactions.create(input);
    expect(summary.displayAmount).toBe("-1250.00");
    expect(summary.displayAccountId).toBe("mock-cash");
    expect(summary.displayKind).toBe("expense");
    expect(summary.displayAccountCount).toBe(2);
  });

  it("records an ISO date-time occurred_at and keeps it on the saved transaction", async () => {
    const transactions = withAccounts();
    const occurredAt = "2026-11-20T09:41:00.000Z";
    const summary = await transactions.create({
      ...input,
      occurredAt,
      idempotencyKey: "key-datetime",
    });

    expect(summary.occurredAt).toBe(occurredAt);
    const saved = await transactions.findOne(summary.id);
    expect(saved.occurredAt).toEqual(new Date(occurredAt));
    expect(saved.description).toBe("Weekly groceries");
  });

  it("records a money-in entry as income on the receiving balance account", async () => {
    const transactions = withAccounts();
    const summary = await transactions.create({
      description: "Payday",
      occurredAt: "2026-11-18T08:00:00.000Z",
      postings: [
        { accountId: "mock-salary", amount: "-8000.00" },
        { accountId: "mock-cash", amount: "8000.00" },
      ],
      idempotencyKey: "key-income",
    });

    expect(summary).toMatchObject({
      description: "Payday",
      occurredAt: "2026-11-18T08:00:00.000Z",
      displayAmount: "8000.00",
      displayAccountId: "mock-cash",
      displayKind: "income",
      displayAccountCount: 2,
    });
  });

  it("marks a three-leg transaction as a split", async () => {
    const transactions = withAccounts();
    const summary = await transactions.create({
      ...input,
      idempotencyKey: "key-split",
      postings: [
        { accountId: "mock-cash", amount: "-850.00" },
        { accountId: "mock-groceries", amount: "600.00" },
        { accountId: "mock-transport", amount: "250.00" },
      ],
    });
    expect(summary.displayKind).toBe("split");
    expect(summary.displayAccountCount).toBe(3);
    expect(summary.displayAmount).toBe("-850.00");
  });

  it("rejects unbalanced, zero, and unknown-account legs", async () => {
    const transactions = withAccounts();
    await expect(
      transactions.create({
        ...input,
        idempotencyKey: "key-bad-sum",
        postings: [
          { accountId: "mock-cash", amount: "-100.00" },
          { accountId: "mock-groceries", amount: "50.00" },
        ],
      }),
    ).rejects.toThrowError(/sum/);
    await expect(
      transactions.create({
        ...input,
        idempotencyKey: "key-zero",
        postings: [
          { accountId: "mock-cash", amount: "0.00" },
          { accountId: "mock-groceries", amount: "0.00" },
        ],
      }),
    ).rejects.toThrowError(/over/);
    await expect(
      transactions.create({
        ...input,
        idempotencyKey: "key-ghost",
        postings: [
          { accountId: "nope", amount: "-100.00" },
          { accountId: "mock-groceries", amount: "100.00" },
        ],
      }),
    ).rejects.toThrow();
  });

  it("replays the same key and conflicts on a different payload", async () => {
    const transactions = withAccounts();
    const first = await transactions.create(input);
    const replay = await transactions.create(input);
    expect(replay.id).toBe(first.id);
    await expect(
      transactions.create({ ...input, description: "Different" }),
    ).rejects.toThrowError(/already used/);
  });

  it("filters the activity list", async () => {
    const transactions = withAccounts();
    const expenses = await transactions.find({ type: "expense" });
    expect(expenses.items).toHaveLength(3);
    const cash = await transactions.find({ accountId: "mock-cash" });
    expect(cash.items).toHaveLength(3);
    const salary = await transactions.find({ accountId: "mock-salary" });
    expect(salary.items).toHaveLength(1);
  });

  it("seeds the November split with its display summary", async () => {
    const transactions = withAccounts();
    const split = await transactions.findOne("mock-txn-split");
    expect(split.description).toBe("Split");
    expect(split.display).toEqual({
      displayAmount: "-850.00",
      displayAccountId: "mock-cash",
      displayKind: "split",
      displayAccountCount: 3,
    });
  });

  it("creates an account with type and optional icon override, then hides it on delete", async () => {
    const accounts = new MockAccountRepository();
    const id = await accounts.create({
      name: "Emergency",
      type: "asset",
      icon: "bank",
    });
    const created = await accounts.findOne(id);
    expect(created.balance).toBe("0");
    expect(created.type).toBe("asset");
    expect(created.icon).toBe("bank");

    const defaultIconId = await accounts.create({
      name: "Visa",
      type: "liability",
    });
    const defaultIconAccount = await accounts.findOne(defaultIconId);
    expect(defaultIconAccount.type).toBe("liability");
    expect(defaultIconAccount.icon).toBeUndefined();

    await accounts.update(id, { name: "Rainy day", icon: null });
    const updated = await accounts.findOne(id);
    expect(updated.name).toBe("Rainy day");
    expect(updated.icon).toBeUndefined();

    await accounts.delete(id);
    await expect(accounts.findOne(id)).rejects.toThrow();
    expect((await accounts.find()).items.map((item) => item.id)).not.toContain(
      id,
    );
    expect(accounts.getAccountType(id)).toBe("asset");
  });

  it("rejects duplicate account names and keeps names unique per live account", async () => {
    const accounts = new MockAccountRepository();
    await expect(
      accounts.create({ name: " cash ", type: "asset" }),
    ).rejects.toThrowError(/already exists/);

    const id = await accounts.create({ name: "Bank", type: "asset" });
    await expect(accounts.update(id, { name: "CASH" })).rejects.toThrowError(
      /already exists/,
    );

    await accounts.update(id, { name: "  bank  " });
    expect((await accounts.findOne(id)).name).toBe("bank");
  });

  it("signs in with a mock session", async () => {
    const provider = new MockIdentityProvider();
    const session = await provider.signIn("jiya@example.com", "password");
    expect(session.accessToken).toBe("mock-access-token");
    expect(session.idToken.split(".")).toHaveLength(3);
  });

  it("rejects missing or mismatched original occurred_at when reversing", async () => {
    const transactions = withAccounts();
    await expect(
      transactions.reverse({
        id: "mock-txn-groceries",
        originalOccurredAt: "   ",
        occurredAt: "2026-11-22T00:00:00Z",
      }),
    ).rejects.toBeInstanceOf(TransactionValidationError);
    await expect(
      transactions.reverse({
        id: "mock-txn-groceries",
        originalOccurredAt: "2026-11-19T00:00:00Z",
        occurredAt: "2026-11-22T00:00:00Z",
      }),
    ).rejects.toBeInstanceOf(TransactionNotFoundError);
    expect(
      (await transactions.findOne("mock-txn-groceries")).reversedAt,
    ).toBeUndefined();
  });

  it("derives dashboard balances from live mock accounts and reflects mutations", async () => {
    const accounts = new MockAccountRepository();
    const dashboard = new MockDashboardRepository(accounts);

    expect(await dashboard.find()).toEqual([
      expect.objectContaining({
        id: "mock-cash",
        name: "Cash",
        balance: "6500",
        type: "asset",
        icon: "cash",
      }),
      expect.objectContaining({ id: "mock-groceries", balance: "1250" }),
      expect.objectContaining({ id: "mock-transport", balance: "250" }),
      expect.objectContaining({ id: "mock-salary", balance: "8000" }),
    ]);

    await accounts.update("mock-cash", { name: "Wallet", icon: "bank" });
    await accounts.delete("mock-salary");
    const id = await accounts.create({ name: "Card", type: "liability" });

    const live = await dashboard.find();
    expect(live.map((item) => item.id)).not.toContain("mock-salary");
    expect(live).toContainEqual(
      expect.objectContaining({
        id: "mock-cash",
        name: "Wallet",
        icon: "bank",
        balance: "6500",
      }),
    );
    expect(live).toContainEqual(
      expect.objectContaining({
        id,
        name: "Card",
        type: "liability",
        balance: "0",
      }),
    );
  });

  it("serves L3 statement entries newest first with pagination and live account metadata", async () => {
    const accounts = new MockAccountRepository();
    const transactions = new MockTransactionRepository(
      async (id) => accounts.getAccountType(id),
      undefined,
      async (id) => accounts.getDisplayAccount(id),
    );
    const entries = new MockAccountStatementRepository(accounts, transactions);

    const first = await entries.findEntries("mock-cash", { limit: 2 });
    expect(first.items.map((item) => item.description)).toEqual([
      "Weekly groceries",
      "Payday",
    ]);
    expect(first.items[0]).toMatchObject({
      transactionId: "mock-txn-groceries",
      accountId: "mock-cash",
      amount: "-1250.00",
      occurredAt: new Date("2026-11-20T00:00:00Z"),
      account: {
        id: "mock-cash",
        name: "Cash",
        type: "asset",
        icon: "cash",
      },
    });
    expect(first.nextCursor).toBe("2");

    const second = await entries.findEntries("mock-cash", {
      limit: 2,
      cursor: first.nextCursor ?? undefined,
    });
    expect(second.items.map((item) => item.description)).toEqual([
      "Bus fare",
      "Split",
    ]);
    expect(second.nextCursor).toBeNull();

    // Reversed pair is hidden from statement entries.
    const all = await entries.findEntries("mock-cash");
    expect(all.items.map((item) => item.description)).not.toContain(
      "Reversed groceries",
    );
    expect(
      all.items.some((item) => item.transactionId.includes("reversed")),
    ).toBe(false);

    await expect(entries.findEntries("mock-missing")).rejects.toBeInstanceOf(
      AccountNotFoundError,
    );
    await accounts.delete("mock-salary");
    await expect(entries.findEntries("mock-salary")).rejects.toBeInstanceOf(
      AccountNotFoundError,
    );
    await expect(
      entries.findEntries("mock-cash", { limit: 0 }),
    ).rejects.toBeInstanceOf(AccountValidationError);
  });

  it("keeps the category mock working", async () => {
    const categories = new MockCategoryRepository();
    expect((await categories.find()).items).toHaveLength(3);
  });

  it("reverses a transaction with negated postings, link fields, and 409 on replay", async () => {
    const transactions = withAccounts();
    const reversal = await transactions.reverse({
      id: "mock-txn-groceries",
      originalOccurredAt: "2026-11-20T00:00:00Z",
      occurredAt: "2026-11-22T00:00:00Z",
    });

    const original = await transactions.findOne("mock-txn-groceries");
    expect(original.reversedAt).toBeInstanceOf(Date);
    expect(original.reversedByTransactionId).toBe(reversal.id);
    expect(original.reversedByOccurredAt).toEqual(
      new Date("2026-11-22T00:00:00Z"),
    );

    const reversalDetail = await transactions.findOne(reversal.id);
    expect(reversalDetail.reversesTransactionId).toBe("mock-txn-groceries");
    expect(reversalDetail.reversesOccurredAt).toEqual(
      new Date("2026-11-20T00:00:00Z"),
    );
    expect(reversalDetail.postings).toEqual([
      { accountId: "mock-cash", amount: "1250.00" },
      { accountId: "mock-groceries", amount: "-1250.00" },
    ]);
    expect(reversalDetail.display?.displayAmount).toBe("1250.00");

    await expect(
      transactions.reverse({
        id: "mock-txn-groceries",
        originalOccurredAt: "2026-11-20T00:00:00Z",
        occurredAt: "2026-11-23T00:00:00Z",
      }),
    ).rejects.toBeInstanceOf(TransactionAlreadyReversedError);

    const page = await transactions.find();
    expect(page.items.map((item) => item.id)).not.toContain(
      "mock-txn-groceries",
    );
    expect(page.items.map((item) => item.id)).not.toContain(reversal.id);
  });

  it("lists reversed pairs from the mock reversed read and paginates pairs", async () => {
    const accounts = new MockAccountRepository();
    const transactions = new MockTransactionRepository(
      async (id) => accounts.getAccountType(id),
      undefined,
      async (id) => accounts.getDisplayAccount(id),
    );

    const page = await transactions.findReversed();
    expect(page.nextCursor).toBeNull();
    expect(page.items).toHaveLength(2);
    expect(page.items[0]).toMatchObject({
      id: "mock-reversed-groceries",
      rowType: "original",
      displayAmount: "-1250.00",
      displayKind: "expense",
      displayAccount: {
        id: "mock-cash",
        name: "Cash",
        type: "asset",
        icon: "cash",
      },
      reversedByTransactionId: "mock-reversed-groceries-reversal",
      reversedByOccurredAt: new Date("2026-11-22T00:00:00Z"),
    });
    expect(page.items[1]).toMatchObject({
      id: "mock-reversed-groceries-reversal",
      rowType: "reversal",
      displayAmount: "1250.00",
      displayKind: "reversal",
      displayAccount: {
        id: "mock-cash",
        name: "Cash",
        type: "asset",
        icon: "cash",
      },
      reversesTransactionId: "mock-reversed-groceries",
      reversesOccurredAt: new Date("2026-11-20T00:00:00Z"),
    });

    const runtime = await transactions.reverse({
      id: "mock-txn-groceries",
      originalOccurredAt: "2026-11-20T00:00:00Z",
      occurredAt: "2026-11-23T00:00:00Z",
    });
    const paged = await transactions.findReversed({ limit: 1 });
    expect(paged.items.map((item) => item.id)).toEqual([
      "mock-txn-groceries",
      runtime.id,
    ]);
    expect(paged.nextCursor).toBeTruthy();
    const next = await transactions.findReversed({
      limit: 1,
      cursor: paged.nextCursor ?? undefined,
    });
    expect(next.items.map((item) => item.id)).toEqual([
      "mock-reversed-groceries",
      "mock-reversed-groceries-reversal",
    ]);
    expect(next.nextCursor).toBeNull();
  });

  it("keeps reversed history empty for an empty mock store", async () => {
    const transactions = new MockTransactionRepository(
      async () => undefined,
      [],
    );
    expect((await transactions.findReversed()).items).toEqual([]);
  });

  it("serves the guide 18/19 reversed pair detail fixtures and hides them from activity", async () => {
    const transactions = withAccounts();
    const original = await transactions.findOne("mock-reversed-groceries");
    const reversal = await transactions.findOne(
      "mock-reversed-groceries-reversal",
    );

    expect(original.reversedAt).toEqual(new Date("2026-11-22T00:00:00Z"));
    expect(original.reversedByTransactionId).toBe(
      "mock-reversed-groceries-reversal",
    );
    expect(original.reversedByOccurredAt).toEqual(
      new Date("2026-11-22T00:00:00Z"),
    );
    expect(reversal.reversesTransactionId).toBe("mock-reversed-groceries");
    expect(reversal.reversesOccurredAt).toEqual(
      new Date("2026-11-20T00:00:00Z"),
    );

    const page = await transactions.find();
    expect(page.items.map((item) => item.id)).not.toContain(
      "mock-reversed-groceries",
    );
    expect(page.items.map((item) => item.id)).not.toContain(
      "mock-reversed-groceries-reversal",
    );
    await expect(
      transactions.reverse({
        id: "mock-reversed-groceries",
        originalOccurredAt: "2026-11-20T00:00:00Z",
        occurredAt: "2026-11-23T00:00:00Z",
      }),
    ).rejects.toBeInstanceOf(TransactionAlreadyReversedError);
  });
});
