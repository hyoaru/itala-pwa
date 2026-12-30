import { AxiosError, type AxiosInstance, type AxiosResponse } from "axios";
import { describe, expect, it, vi } from "vitest";
import {
  AccountNotFoundError,
  AccountValidationError,
} from "@/application/ports/account-repository";
import { HttpAccountStatementRepository } from "./implementation";

const axiosError = (status: number, data?: unknown) =>
  new AxiosError(
    `Request failed with status code ${status}`,
    "ERR_BAD_REQUEST",
    undefined,
    undefined,
    { status, data } as AxiosResponse,
  );

describe("HttpAccountStatementRepository", () => {
  it("gets account statement entries with limit and cursor params", async () => {
    const httpClient = { get: vi.fn() } as unknown as AxiosInstance;
    vi.mocked(httpClient.get).mockResolvedValue({
      data: {
        items: [
          {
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
          },
        ],
        next_cursor: "cursor-2",
      },
    });

    const repository = new HttpAccountStatementRepository(httpClient);
    const result = await repository.findEntries("cash-id", {
      limit: 20,
      cursor: "cursor-1",
    });

    expect(httpClient.get).toHaveBeenCalledWith("/accounts/cash-id/entries", {
      params: { limit: 20, cursor: "cursor-1" },
    });
    expect(result.nextCursor).toBe("cursor-2");
    expect(result.items[0]).toMatchObject({
      id: "entry-1",
      transactionId: "txn-1",
      accountId: "cash-id",
      amount: "-1250.00",
      description: "Weekly groceries",
      occurredAt: new Date("2026-11-20T01:41:00Z"),
    });
  });

  it("sends empty params for the first statement page", async () => {
    const httpClient = { get: vi.fn() } as unknown as AxiosInstance;
    vi.mocked(httpClient.get).mockResolvedValue({
      data: { items: [], next_cursor: null },
    });

    const repository = new HttpAccountStatementRepository(httpClient);
    const result = await repository.findEntries("cash-id");

    expect(httpClient.get).toHaveBeenCalledWith("/accounts/cash-id/entries", {
      params: {},
    });
    expect(result).toEqual({ items: [], nextCursor: null });
  });

  it("maps 404 to AccountNotFoundError and 400 to AccountValidationError", async () => {
    const httpClient = { get: vi.fn() } as unknown as AxiosInstance;
    const repository = new HttpAccountStatementRepository(httpClient);

    vi.mocked(httpClient.get).mockRejectedValueOnce(axiosError(404));
    await expect(repository.findEntries("gone-id")).rejects.toBeInstanceOf(
      AccountNotFoundError,
    );

    vi.mocked(httpClient.get).mockRejectedValueOnce(
      axiosError(400, { message: "invalid cursor" }),
    );
    await expect(repository.findEntries("cash-id")).rejects.toBeInstanceOf(
      AccountValidationError,
    );
  });
});
