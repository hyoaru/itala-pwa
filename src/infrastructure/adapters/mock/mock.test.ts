import { describe, expect, it } from "vitest";
import { MockAccountRepository } from "./account-repository";
import { MockCategoryRepository } from "./category-repository";
import { MockIdentityProvider } from "./identity-provider";
import { MockTransactionRepository } from "./transaction-repository";
import { TransactionType } from "@/domain/value-objects";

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

  it("derives transaction type from the category", async () => {
    const categories = new MockCategoryRepository();
    const transactions = new MockTransactionRepository(
      async (categoryId) =>
        (await categories.findOne(categoryId)).transactionType,
    );
    const id = await transactions.create(
      "500",
      "mock-cash",
      "mock-cat-salary",
      "Bonus",
      new Date("2026-11-21T00:00:00Z"),
      "key-1",
    );
    const created = await transactions.findOne(id);
    expect(created.type).toBe(TransactionType.Income);
  });

  it("filters the activity list", async () => {
    const transactions = new MockTransactionRepository();
    const expenses = await transactions.find({ type: TransactionType.Expense });
    expect(expenses.items).toHaveLength(2);
    const cash = await transactions.find({ accountId: "mock-cash" });
    expect(cash.items).toHaveLength(3);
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
});
