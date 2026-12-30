import { describe, expect, it } from "vitest";
import { AccountStatementEntry } from "@/domain/entities";
import { toAccountStatementEntry } from "./mapper";

describe("account statement repository http mapper", () => {
  it("maps statement entries with occurred_at and account metadata", () => {
    const entry = toAccountStatementEntry({
      id: "entry-1",
      transaction_id: "txn-1",
      account_id: "cash-id",
      account: {
        id: "cash-id",
        name: "Cash",
        type: "asset",
        icon: "cash",
      },
      amount: "-1250.00",
      description: "Weekly groceries",
      transaction_occurred_at: "2026-11-20T01:41:00Z",
    });

    expect(entry).toBeInstanceOf(AccountStatementEntry);
    expect(entry).toMatchObject({
      id: "entry-1",
      transactionId: "txn-1",
      accountId: "cash-id",
      amount: "-1250.00",
      description: "Weekly groceries",
      occurredAt: new Date("2026-11-20T01:41:00Z"),
      account: {
        id: "cash-id",
        name: "Cash",
        type: "asset",
        icon: "cash",
      },
    });
  });

  it("leaves account metadata absent when it is omitted or blank", () => {
    const entry = toAccountStatementEntry({
      id: "entry-2",
      transaction_id: "txn-2",
      account_id: "deleted-id",
      account: null,
      amount: 50,
      description: "Old entry",
      transaction_occurred_at: "2026-11-21T00:00:00Z",
    });
    expect(entry.account).toBeUndefined();
    expect(entry.amount).toBe("50");
  });

  it("drops empty icon overrides so the type default applies", () => {
    const entry = toAccountStatementEntry({
      id: "entry-3",
      transaction_id: "txn-3",
      account_id: "bank-id",
      account: { id: "bank-id", name: "Bank", type: "asset", icon: "" },
      amount: "100.00",
      description: "Deposit",
      transaction_occurred_at: "2026-11-22T00:00:00Z",
    });
    expect(entry.account).toEqual({
      id: "bank-id",
      name: "Bank",
      type: "asset",
      icon: undefined,
    });
  });
});
