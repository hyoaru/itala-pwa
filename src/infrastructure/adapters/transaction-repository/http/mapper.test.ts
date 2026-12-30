import { describe, expect, it } from "vitest";

import { Transaction } from "@/domain/entities";
import { TransactionType } from "@/domain/value-objects";
import {
  toReversedTransaction,
  toTransaction,
  transactionTypeFromServer,
  transactionTypeToServer,
} from "./mapper";

describe("transaction repository http mapper", () => {
  it("maps a server item to a Transaction entity", () => {
    const transaction = toTransaction({
      id: "txn-123",
      amount: "100.00",
      type: "EXPENSE",
      account_id: "account-1",
      category_id: "category-1",
      description: "Lunch",
      occurred_at: "2024-01-01T00:00:00.000Z",
      created_at: "2024-01-02T00:00:00.000Z",
      updated_at: "2024-01-03T00:00:00.000Z",
    });

    expect(transaction).toBeInstanceOf(Transaction);
    expect(transaction.id).toBe("txn-123");
    expect(transaction.amount).toBe("100.00");
    expect(transaction.type).toBe(TransactionType.Expense);
    expect(transaction.accountId).toBe("account-1");
    expect(transaction.categoryId).toBe("category-1");
    expect(transaction.description).toBe("Lunch");
    expect(transaction.occurredAt).toEqual(
      new Date("2024-01-01T00:00:00.000Z"),
    );
    expect(transaction.createdAt).toEqual(new Date("2024-01-02T00:00:00.000Z"));
    expect(transaction.updatedAt).toEqual(new Date("2024-01-03T00:00:00.000Z"));
  });

  it("maps server types to domain transaction types", () => {
    expect(transactionTypeFromServer.INCOME).toBe(TransactionType.Income);
    expect(transactionTypeFromServer.EXPENSE).toBe(TransactionType.Expense);
  });

  it("maps domain transaction types to server types", () => {
    expect(transactionTypeToServer[TransactionType.Income]).toBe("INCOME");
    expect(transactionTypeToServer[TransactionType.Expense]).toBe("EXPENSE");
  });

  it("maps L4 postings and reversed link fields", () => {
    const transaction = toTransaction({
      id: "txn-reversal",
      amount: "1250.00",
      type: "INCOME",
      account_id: "account-1",
      category_id: "category-1",
      description: "Weekly groceries",
      occurred_at: "2026-11-22T00:00:00.000Z",
      created_at: "2026-11-22T00:00:00.000Z",
      updated_at: "2026-11-22T00:00:00.000Z",
      postings: [
        { account_id: "account-1", amount: "1250.00" },
        { account_id: "account-2", amount: "-1250.00" },
      ],
      reverses_transaction_id: "txn-original",
      reverses_occurred_at: "2026-11-20T00:00:00.000Z",
    });

    expect(transaction.postings).toEqual([
      { accountId: "account-1", amount: "1250.00" },
      { accountId: "account-2", amount: "-1250.00" },
    ]);
    expect(transaction.reversesTransactionId).toBe("txn-original");
    expect(transaction.reversesOccurredAt).toEqual(
      new Date("2026-11-20T00:00:00.000Z"),
    );

    const original = toTransaction({
      id: "txn-original",
      amount: "1250.00",
      type: "EXPENSE",
      account_id: "account-1",
      category_id: "category-1",
      description: "Weekly groceries",
      occurred_at: "2026-11-20T00:00:00.000Z",
      created_at: "2026-11-20T00:00:00.000Z",
      updated_at: "2026-11-20T00:00:00.000Z",
      reversed_at: "2026-11-22T00:00:00.000Z",
      reversed_by_transaction_id: "txn-reversal",
      reversed_by_occurred_at: "2026-11-22T00:00:00.000Z",
    });

    expect(original.reversedAt).toEqual(new Date("2026-11-22T00:00:00.000Z"));
    expect(original.reversedByTransactionId).toBe("txn-reversal");
    expect(original.reversedByOccurredAt).toEqual(
      new Date("2026-11-22T00:00:00.000Z"),
    );
  });

  it("maps L2 summary display fields and display_account metadata", () => {
    const transaction = toTransaction({
      id: "txn-1",
      transaction_id: "txn-1",
      description: "Weekly groceries",
      occurred_at: "2026-11-20T01:41:00Z",
      display_amount: "-1250.00",
      display_account_id: "cash-id",
      display_account: {
        id: "cash-id",
        name: "Cash",
        type: "asset",
        icon: "cash",
      },
      display_kind: "expense",
      display_account_count: 2,
    });

    expect(transaction.display).toEqual({
      displayAmount: "-1250.00",
      displayAccountId: "cash-id",
      displayKind: "expense",
      displayAccountCount: 2,
      displayAccount: {
        id: "cash-id",
        name: "Cash",
        type: "asset",
        icon: "cash",
      },
    });
    expect(transaction.type).toBe(TransactionType.Expense);
    expect(transaction.amount).toBe("1250.00");
    expect(transaction.accountId).toBe("cash-id");
  });

  it("keeps display_account absent when the account metadata is missing", () => {
    const transaction = toTransaction({
      id: "txn-2",
      description: "Old entry",
      occurred_at: "2026-11-20T01:41:00Z",
      display_amount: "-50.00",
      display_account_id: "missing-id",
      display_kind: "expense",
      display_account_count: 2,
    });

    expect(transaction.display?.displayAccount).toBeUndefined();
    expect(transaction.display?.displayAccountId).toBe("missing-id");
  });

  it("maps L4 detail postings with account metadata and derives display", () => {
    const transaction = toTransaction({
      id: "txn-original",
      description: "Weekly groceries",
      occurred_at: "2026-11-20T01:41:00Z",
      created_at: "2026-11-20T01:41:00Z",
      reversed_at: "2026-11-22T00:00:00Z",
      reversed_by_transaction_id: "txn-reversal",
      reversed_by_occurred_at: "2026-11-22T00:00:00Z",
      postings: [
        {
          id: "posting-1",
          account_id: "cash-id",
          account: { id: "cash-id", name: "Cash", type: "asset" },
          amount: "-1250.00",
        },
        {
          id: "posting-2",
          account_id: "groceries-id",
          account: {
            id: "groceries-id",
            name: "Groceries",
            type: "expense",
            icon: "basket",
          },
          amount: "1250.00",
        },
      ],
    });

    expect(transaction.postings).toEqual([
      {
        accountId: "cash-id",
        amount: "-1250.00",
        account: {
          id: "cash-id",
          name: "Cash",
          type: "asset",
          icon: undefined,
        },
      },
      {
        accountId: "groceries-id",
        amount: "1250.00",
        account: {
          id: "groceries-id",
          name: "Groceries",
          type: "expense",
          icon: "basket",
        },
      },
    ]);
    expect(transaction.display).toMatchObject({
      displayAmount: "-1250.00",
      displayAccountId: "cash-id",
      displayKind: "expense",
      displayAccountCount: 2,
    });
    expect(transaction.reversedByTransactionId).toBe("txn-reversal");
    expect(transaction.reversedByOccurredAt).toEqual(
      new Date("2026-11-22T00:00:00Z"),
    );
  });

  it("maps reversed rows with link timestamps and display_account metadata", () => {
    const row = toReversedTransaction({
      id: "txn-1",
      transaction_id: "txn-1",
      description: "Weekly groceries",
      occurred_at: "2026-11-20T01:41:00Z",
      display_amount: "-1250.00",
      display_account_id: "cash-id",
      display_account: { id: "cash-id", name: "Cash", type: "asset" },
      display_kind: "expense",
      display_account_count: 2,
      row_type: "original",
      reversed_by_transaction_id: "txn-2",
      reversed_by_occurred_at: "2026-11-22T00:00:00Z",
    });

    expect(row).toEqual({
      id: "txn-1",
      transactionId: "txn-1",
      description: "Weekly groceries",
      occurredAt: new Date("2026-11-20T01:41:00Z"),
      displayAmount: "-1250.00",
      displayAccountId: "cash-id",
      displayAccount: {
        id: "cash-id",
        name: "Cash",
        type: "asset",
        icon: undefined,
      },
      displayKind: "expense",
      displayAccountCount: 2,
      rowType: "original",
      reversedByTransactionId: "txn-2",
      reversedByOccurredAt: new Date("2026-11-22T00:00:00Z"),
      reversesTransactionId: undefined,
      reversesOccurredAt: undefined,
    });
  });
});
