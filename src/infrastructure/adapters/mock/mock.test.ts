import { describe, expect, it } from "vitest";
import { MockAccountRepository } from "./account-repository";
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

  it("creates and deletes an account", async () => {
    const accounts = new MockAccountRepository();
    const id = await accounts.create("Emergency");
    expect((await accounts.findOne(id)).balance).toBe("0");
    await accounts.delete(id);
    await expect(accounts.findOne(id)).rejects.toThrow();
  });

  it("signs in with a mock session", async () => {
    const provider = new MockIdentityProvider();
    const session = await provider.signIn("jiya@example.com", "password");
    expect(session.accessToken).toBe("mock-access-token");
    expect(session.idToken.split(".")).toHaveLength(3);
  });

  it("keeps the category mock working", async () => {
    const categories = new MockCategoryRepository();
    expect((await categories.find()).items).toHaveLength(3);
  });
});
