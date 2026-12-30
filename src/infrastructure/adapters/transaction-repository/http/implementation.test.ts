import { AxiosError, type AxiosInstance, type AxiosResponse } from "axios";
import { describe, expect, it, vi } from "vitest";

import { AccountNotFoundError } from "@/application/ports/account-repository";
import { Transaction } from "@/domain/entities";
import { TransactionType } from "@/domain/value-objects";
import { HttpTransactionRepository } from "./implementation";
import {
  TransactionAlreadyReversedError,
  TransactionConflictError,
  TransactionLockedError,
  TransactionNotFoundError,
} from "@/application/ports/transaction-repository";

describe("HttpTransactionRepository", () => {
  it("creates a transaction and returns its summary", async () => {
    const httpClient = { post: vi.fn() } as unknown as AxiosInstance;

    const occurredAt = "2026-11-20T09:41:00.000Z";
    vi.mocked(httpClient.post).mockResolvedValue({
      data: {
        id: "txn-123",
        description: "Weekly groceries",
        occurred_at: occurredAt,
        display_amount: "-1250.00",
        display_account_id: "account-1",
        display_kind: "expense",
        display_account_count: 2,
      },
    });

    const repository = new HttpTransactionRepository(httpClient);
    const result = await repository.create({
      description: "Weekly groceries",
      occurredAt,
      postings: [
        { accountId: "account-1", amount: "-1250.00" },
        { accountId: "account-2", amount: "1250.00" },
      ],
      idempotencyKey: "key-1",
    });

    expect(result).toEqual({
      id: "txn-123",
      description: "Weekly groceries",
      occurredAt,
      displayAmount: "-1250.00",
      displayAccountId: "account-1",
      displayKind: "expense",
      displayAccountCount: 2,
    });

    expect(httpClient.post).toHaveBeenCalledWith(
      "/transactions",
      {
        description: "Weekly groceries",
        occurred_at: occurredAt,
        postings: [
          { account_id: "account-1", amount: "-1250.00" },
          { account_id: "account-2", amount: "1250.00" },
        ],
      },
      {
        headers: {
          "Idempotency-Key": "key-1",
        },
      },
    );
  });

  it("throws a TransactionValidationError on a 400", async () => {
    const httpClient = { post: vi.fn() } as unknown as AxiosInstance;

    vi.mocked(httpClient.post).mockRejectedValue(
      new AxiosError(
        "Request failed with status code 400",
        "ERR_BAD_REQUEST",
        undefined,
        undefined,
        {
          status: 400,
          data: { message: "Legs do not sum to zero", field: "postings" },
        } as AxiosResponse,
      ),
    );

    const repository = new HttpTransactionRepository(httpClient);
    const promise = repository.create({
      description: "Broken",
      occurredAt: "2026-12-01",
      postings: [
        { accountId: "account-1", amount: "-100.00" },
        { accountId: "account-2", amount: "50.00" },
      ],
      idempotencyKey: "key-1",
    });
    await expect(promise).rejects.toMatchObject({
      name: "TransactionValidationError",
      field: "postings",
    });
  });

  it("throws a TransactionLockedError when the resource is locked", async () => {
    const httpClient = { post: vi.fn() } as unknown as AxiosInstance;

    vi.mocked(httpClient.post).mockRejectedValue(
      new AxiosError(
        "Request failed with status code 409",
        "ERR_BAD_REQUEST",
        undefined,
        undefined,
        {
          status: 409,
          data: { code: "RESOURCE_LOCKED" },
        } as AxiosResponse,
      ),
    );

    const repository = new HttpTransactionRepository(httpClient);
    const promise = repository.create({
      description: "Weekly groceries",
      occurredAt: "2026-12-01",
      postings: [
        { accountId: "account-1", amount: "-1250.00" },
        { accountId: "account-2", amount: "1250.00" },
      ],
      idempotencyKey: "key-1",
    });
    await expect(promise).rejects.toBeInstanceOf(TransactionLockedError);
  });

  it("throws a TransactionConflictError when the resource conflicts", async () => {
    const httpClient = { post: vi.fn() } as unknown as AxiosInstance;

    vi.mocked(httpClient.post).mockRejectedValue(
      new AxiosError(
        "Request failed with status code 409",
        "ERR_BAD_REQUEST",
        undefined,
        undefined,
        {
          status: 409,
          data: { code: "VERSION_CONFLICT" },
        } as AxiosResponse,
      ),
    );

    const repository = new HttpTransactionRepository(httpClient);
    const promise = repository.create({
      description: "Weekly groceries",
      occurredAt: "2026-12-01",
      postings: [
        { accountId: "account-1", amount: "-1250.00" },
        { accountId: "account-2", amount: "1250.00" },
      ],
      idempotencyKey: "key-1",
    });
    await expect(promise).rejects.toBeInstanceOf(TransactionConflictError);
  });

  it("finds a transaction by ID and maps it to a domain entity", async () => {
    const httpClient = { get: vi.fn() } as unknown as AxiosInstance;

    vi.mocked(httpClient.get).mockResolvedValue({
      data: {
        id: "txn-123",
        amount: "100.00",
        type: "INCOME",
        account_id: "account-1",
        category_id: "category-1",
        description: "Lunch",
        occurred_at: "2024-01-01T00:00:00.000Z",
        created_at: "2024-01-02T00:00:00.000Z",
        updated_at: "2024-01-03T00:00:00.000Z",
      },
    });

    const repository = new HttpTransactionRepository(httpClient);
    const result = await repository.findOne("txn-123");

    expect(httpClient.get).toHaveBeenCalledWith("/transactions/txn-123");
    expect(result).toBeInstanceOf(Transaction);
    expect(result.id).toBe("txn-123");
    expect(result.amount).toBe("100.00");
    expect(result.type).toBe(TransactionType.Income);
    expect(result.accountId).toBe("account-1");
    expect(result.categoryId).toBe("category-1");
    expect(result.description).toBe("Lunch");
    expect(result.occurredAt).toEqual(new Date("2024-01-01T00:00:00.000Z"));
    expect(result.createdAt).toEqual(new Date("2024-01-02T00:00:00.000Z"));
    expect(result.updatedAt).toEqual(new Date("2024-01-03T00:00:00.000Z"));
  });

  it("fetches detail with the occurred_at lookup query key", async () => {
    const httpClient = { get: vi.fn() } as unknown as AxiosInstance;

    vi.mocked(httpClient.get).mockResolvedValue({
      data: {
        id: "txn-123",
        description: "Weekly groceries",
        occurred_at: "2026-11-20T01:41:00Z",
        created_at: "2026-11-20T01:41:00Z",
        reversed_at: "2026-11-22T00:00:00Z",
        reversed_by_transaction_id: "txn-456",
        reversed_by_occurred_at: "2026-11-22T00:00:00Z",
        postings: [
          {
            account_id: "cash-id",
            account: { id: "cash-id", name: "Cash", type: "asset" },
            amount: "-1250.00",
          },
        ],
      },
    });

    const repository = new HttpTransactionRepository(httpClient);
    const result = await repository.findOne("txn-123", "2026-11-20T01:41:00Z");

    expect(httpClient.get).toHaveBeenCalledWith("/transactions/txn-123", {
      params: { occurred_at: "2026-11-20T01:41:00Z" },
    });
    expect(result.id).toBe("txn-123");
    expect(result.postings).toEqual([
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
    ]);
    expect(result.reversedByTransactionId).toBe("txn-456");
  });

  it("maps L2 activity summaries with display_account metadata", async () => {
    const httpClient = { get: vi.fn() } as unknown as AxiosInstance;

    vi.mocked(httpClient.get).mockResolvedValue({
      data: {
        items: [
          {
            id: "txn-123",
            transaction_id: "txn-123",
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
          },
        ],
        next_cursor: null,
      },
    });

    const repository = new HttpTransactionRepository(httpClient);
    const result = await repository.find();

    expect(result.items[0].display).toEqual({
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
  });

  it("lists reversed rows from GET /transactions/reversed with cursor params", async () => {
    const httpClient = { get: vi.fn() } as unknown as AxiosInstance;

    vi.mocked(httpClient.get).mockResolvedValue({
      data: {
        items: [
          {
            id: "txn-original",
            transaction_id: "txn-original",
            description: "Weekly groceries",
            occurred_at: "2026-11-20T01:41:00Z",
            display_amount: "-1250.00",
            display_account_id: "cash-id",
            display_account: {
              id: "cash-id",
              name: "Cash",
              type: "asset",
            },
            display_kind: "expense",
            display_account_count: 2,
            row_type: "original",
            reversed_by_transaction_id: "txn-reversal",
            reversed_by_occurred_at: "2026-11-22T00:00:00Z",
          },
          {
            id: "txn-reversal",
            transaction_id: "txn-reversal",
            description: "Weekly groceries",
            occurred_at: "2026-11-22T00:00:00Z",
            display_amount: "1250.00",
            display_account_id: "cash-id",
            display_account: null,
            display_kind: "reversal",
            display_account_count: 2,
            row_type: "reversal",
            reverses_transaction_id: "txn-original",
            reverses_occurred_at: "2026-11-20T01:41:00Z",
          },
        ],
        next_cursor: "cursor-2",
      },
    });

    const repository = new HttpTransactionRepository(httpClient);
    const result = await repository.findReversed({
      limit: 20,
      cursor: "cursor-1",
    });

    expect(httpClient.get).toHaveBeenCalledWith("/transactions/reversed", {
      params: { limit: 20, cursor: "cursor-1" },
    });
    expect(result.nextCursor).toBe("cursor-2");
    expect(result.items).toHaveLength(2);
    expect(result.items[0]).toMatchObject({
      id: "txn-original",
      rowType: "original",
      displayKind: "expense",
      displayAmount: "-1250.00",
      reversedByTransactionId: "txn-reversal",
      reversedByOccurredAt: new Date("2026-11-22T00:00:00Z"),
      displayAccount: { id: "cash-id", name: "Cash", type: "asset" },
    });
    expect(result.items[1]).toMatchObject({
      id: "txn-reversal",
      rowType: "reversal",
      displayKind: "reversal",
      displayAmount: "1250.00",
      displayAccount: undefined,
      reversesTransactionId: "txn-original",
      reversesOccurredAt: new Date("2026-11-20T01:41:00Z"),
    });
  });

  it("throws a TransactionNotFoundError when the transaction does not exist", async () => {
    const httpClient = { get: vi.fn() } as unknown as AxiosInstance;

    vi.mocked(httpClient.get).mockRejectedValue(
      new AxiosError(
        "Request failed with status code 404",
        "ERR_BAD_REQUEST",
        undefined,
        undefined,
        {
          status: 404,
        } as AxiosResponse,
      ),
    );

    const repository = new HttpTransactionRepository(httpClient);
    const promise = repository.findOne("txn-123");
    await expect(promise).rejects.toBeInstanceOf(TransactionNotFoundError);
  });

  it("finds transactions and maps the page", async () => {
    const httpClient = { get: vi.fn() } as unknown as AxiosInstance;

    vi.mocked(httpClient.get).mockResolvedValue({
      data: {
        items: [
          {
            id: "txn-123",
            amount: "100.00",
            type: "EXPENSE",
            account_id: "account-1",
            category_id: "category-1",
            description: "Lunch",
            occurred_at: "2024-01-01T00:00:00.000Z",
            created_at: "2024-01-02T00:00:00.000Z",
            updated_at: "2024-01-03T00:00:00.000Z",
          },
        ],
        next_cursor: "cursor-1",
      },
    });

    const repository = new HttpTransactionRepository(httpClient);
    const result = await repository.find();

    expect(httpClient.get).toHaveBeenCalledWith("/transactions", {
      params: {},
    });
    expect(result.nextCursor).toBe("cursor-1");
    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toBeInstanceOf(Transaction);
    expect(result.items[0].id).toBe("txn-123");
    expect(result.items[0].type).toBe(TransactionType.Expense);
  });

  it("passes query filters as request params", async () => {
    const httpClient = { get: vi.fn() } as unknown as AxiosInstance;

    vi.mocked(httpClient.get).mockResolvedValue({
      data: { items: [], next_cursor: null },
    });

    const repository = new HttpTransactionRepository(httpClient);
    await repository.find({
      type: TransactionType.Income,
      accountId: "account-1",
      categoryId: "category-1",
      from: "2024-01-01",
      to: "2024-01-31",
      cursor: "cursor-1",
    });

    expect(httpClient.get).toHaveBeenCalledWith("/transactions", {
      params: {
        type: "INCOME",
        account_id: "account-1",
        category_id: "category-1",
        from: "2024-01-01",
        to: "2024-01-31",
        cursor: "cursor-1",
      },
    });
  });

  it("updates a transaction", async () => {
    const httpClient = { put: vi.fn() } as unknown as AxiosInstance;

    vi.mocked(httpClient.put).mockResolvedValue({});

    const repository = new HttpTransactionRepository(httpClient);
    await repository.update(
      "txn-123",
      "100.00",
      "account-1",
      "category-1",
      "Lunch",
      new Date("2024-01-01T00:00:00.000Z"),
      "key-1",
    );

    expect(httpClient.put).toHaveBeenCalledWith(
      "/transactions/txn-123",
      {
        amount: "100.00",
        account_id: "account-1",
        category_id: "category-1",
        description: "Lunch",
        occurred_at: "2024-01-01T00:00:00.000Z",
      },
      {
        headers: {
          "Idempotency-Key": "key-1",
        },
      },
    );
  });

  it("throws a TransactionLockedError when the resource is locked", async () => {
    const httpClient = { put: vi.fn() } as unknown as AxiosInstance;

    vi.mocked(httpClient.put).mockRejectedValue(
      new AxiosError(
        "Request failed with status code 409",
        "ERR_BAD_REQUEST",
        undefined,
        undefined,
        {
          status: 409,
          data: { code: "RESOURCE_LOCKED" },
        } as AxiosResponse,
      ),
    );

    const repository = new HttpTransactionRepository(httpClient);
    const promise = repository.update(
      "txn-123",
      "100.00",
      "account-1",
      "category-1",
      "Lunch",
      new Date("2024-01-01T00:00:00.000Z"),
      "key-1",
    );
    await expect(promise).rejects.toBeInstanceOf(TransactionLockedError);
  });

  it("throws a TransactionConflictError when the resource conflicts", async () => {
    const httpClient = { put: vi.fn() } as unknown as AxiosInstance;

    vi.mocked(httpClient.put).mockRejectedValue(
      new AxiosError(
        "Request failed with status code 409",
        "ERR_BAD_REQUEST",
        undefined,
        undefined,
        {
          status: 409,
          data: { code: "VERSION_CONFLICT" },
        } as AxiosResponse,
      ),
    );

    const repository = new HttpTransactionRepository(httpClient);
    const promise = repository.update(
      "txn-123",
      "100.00",
      "account-1",
      "category-1",
      "Lunch",
      new Date("2024-01-01T00:00:00.000Z"),
      "key-1",
    );
    await expect(promise).rejects.toBeInstanceOf(TransactionConflictError);
  });

  it("throws a TransactionNotFoundError when the transaction does not exist", async () => {
    const httpClient = { put: vi.fn() } as unknown as AxiosInstance;

    vi.mocked(httpClient.put).mockRejectedValue(
      new AxiosError(
        "Request failed with status code 404",
        "ERR_BAD_REQUEST",
        undefined,
        undefined,
        {
          status: 404,
        } as AxiosResponse,
      ),
    );

    const repository = new HttpTransactionRepository(httpClient);
    const promise = repository.update(
      "txn-123",
      "100.00",
      "account-1",
      "category-1",
      "Lunch",
      new Date("2024-01-01T00:00:00.000Z"),
      "key-1",
    );
    await expect(promise).rejects.toBeInstanceOf(TransactionNotFoundError);
  });

  it("deletes a transaction", async () => {
    const httpClient = { delete: vi.fn() } as unknown as AxiosInstance;

    vi.mocked(httpClient.delete).mockResolvedValue({});

    const repository = new HttpTransactionRepository(httpClient);
    await repository.delete("txn-123");

    expect(httpClient.delete).toHaveBeenCalledWith("/transactions/txn-123");
  });

  it("throws a TransactionNotFoundError when deleting a missing transaction", async () => {
    const httpClient = { delete: vi.fn() } as unknown as AxiosInstance;

    vi.mocked(httpClient.delete).mockRejectedValue(
      new AxiosError(
        "Request failed with status code 404",
        "ERR_BAD_REQUEST",
        undefined,
        undefined,
        {
          status: 404,
        } as AxiosResponse,
      ),
    );

    const repository = new HttpTransactionRepository(httpClient);
    const promise = repository.delete("txn-123");
    await expect(promise).rejects.toBeInstanceOf(TransactionNotFoundError);
  });

  it("reverses a transaction with original occurred_at query and reversal body", async () => {
    const httpClient = { post: vi.fn() } as unknown as AxiosInstance;
    vi.mocked(httpClient.post).mockResolvedValue({
      data: { id: "reversal-123" },
      status: 201,
    });

    const repository = new HttpTransactionRepository(httpClient);
    const result = await repository.reverse({
      id: "txn-123",
      originalOccurredAt: "2026-11-20T00:00:00.000Z",
      occurredAt: "2026-11-22T00:00:00.000Z",
    });

    expect(result).toEqual({ id: "reversal-123" });
    expect(httpClient.post).toHaveBeenCalledWith(
      "/transactions/txn-123/reversal",
      { occurred_at: "2026-11-22T00:00:00.000Z" },
      { params: { occurred_at: "2026-11-20T00:00:00.000Z" } },
    );
  });

  it("maps a 400 reversal to TransactionValidationError", async () => {
    const httpClient = { post: vi.fn() } as unknown as AxiosInstance;
    vi.mocked(httpClient.post).mockRejectedValue(
      new AxiosError(
        "Request failed with status code 400",
        "ERR_BAD_REQUEST",
        undefined,
        undefined,
        {
          status: 400,
          data: {
            message: "invalid request query",
            field: "originalOccurredAt",
          },
        } as AxiosResponse,
      ),
    );

    const repository = new HttpTransactionRepository(httpClient);
    await expect(
      repository.reverse({
        id: "txn-123",
        originalOccurredAt: "not-a-date",
        occurredAt: "2026-11-22T00:00:00.000Z",
      }),
    ).rejects.toMatchObject({
      name: "TransactionValidationError",
      field: "originalOccurredAt",
    });
  });

  it("maps a 404 reversal to TransactionNotFoundError", async () => {
    const httpClient = { post: vi.fn() } as unknown as AxiosInstance;
    vi.mocked(httpClient.post).mockRejectedValue(
      new AxiosError(
        "Request failed with status code 404",
        "ERR_BAD_REQUEST",
        undefined,
        undefined,
        { status: 404 } as AxiosResponse,
      ),
    );

    const repository = new HttpTransactionRepository(httpClient);
    await expect(
      repository.reverse({
        id: "txn-123",
        originalOccurredAt: "2026-11-20T00:00:00.000Z",
        occurredAt: "2026-11-22T00:00:00.000Z",
      }),
    ).rejects.toBeInstanceOf(TransactionNotFoundError);
  });

  it("maps a 404 reversal caused by a missing or deleted account to AccountNotFoundError", async () => {
    const httpClient = { post: vi.fn() } as unknown as AxiosInstance;
    vi.mocked(httpClient.post).mockRejectedValue(
      new AxiosError(
        "Request failed with status code 404",
        "ERR_BAD_REQUEST",
        undefined,
        undefined,
        {
          status: 404,
          data: { code: "RESOURCE_NOT_FOUND", message: "account not found" },
        } as AxiosResponse,
      ),
    );

    const repository = new HttpTransactionRepository(httpClient);
    await expect(
      repository.reverse({
        id: "txn-123",
        originalOccurredAt: "2026-11-20T00:00:00.000Z",
        occurredAt: "2026-11-22T00:00:00.000Z",
      }),
    ).rejects.toBeInstanceOf(AccountNotFoundError);
  });

  it("maps a 409 reversal to TransactionAlreadyReversedError", async () => {
    const httpClient = { post: vi.fn() } as unknown as AxiosInstance;
    vi.mocked(httpClient.post).mockRejectedValue(
      new AxiosError(
        "Request failed with status code 409",
        "ERR_BAD_REQUEST",
        undefined,
        undefined,
        {
          status: 409,
          data: { code: "RESOURCE_CONFLICT" },
        } as AxiosResponse,
      ),
    );

    const repository = new HttpTransactionRepository(httpClient);
    await expect(
      repository.reverse({
        id: "txn-123",
        originalOccurredAt: "2026-11-20T00:00:00.000Z",
        occurredAt: "2026-11-22T00:00:00.000Z",
      }),
    ).rejects.toBeInstanceOf(TransactionAlreadyReversedError);
  });
});
