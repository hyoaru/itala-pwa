import { AxiosError, type AxiosInstance, type AxiosResponse } from "axios";
import { describe, expect, it, vi } from "vitest";

import { Account } from "@/domain/entities";
import { HttpAccountRepository } from "./implementation";
import {
  AccountAlreadyExistsError,
  AccountNotFoundError,
  AccountValidationError,
} from "@/application/ports/account-repository";

const axiosError = (status: number) =>
  new AxiosError(
    `Request failed with status code ${status}`,
    "ERR_BAD_REQUEST",
    undefined,
    undefined,
    { status } as AxiosResponse,
  );

describe("HttpAccountRepository", () => {
  it("creates an account with its type and returns its ID", async () => {
    const httpClient = { post: vi.fn() } as unknown as AxiosInstance;

    vi.mocked(httpClient.post).mockResolvedValue({
      data: { id: "account-123" },
    });

    const repository = new HttpAccountRepository(httpClient);
    const result = await repository.create({ name: "Cash", type: "asset" });

    expect(result).toBe("account-123");
    expect(httpClient.post).toHaveBeenCalledWith("/accounts", {
      name: "Cash",
      type: "asset",
    });
  });

  it("sends an explicit icon override on create only when picked", async () => {
    const httpClient = { post: vi.fn() } as unknown as AxiosInstance;
    vi.mocked(httpClient.post).mockResolvedValue({
      data: { id: "account-456" },
    });

    const repository = new HttpAccountRepository(httpClient);
    await repository.create({ name: "Card", type: "liability", icon: "card" });

    expect(httpClient.post).toHaveBeenCalledWith("/accounts", {
      name: "Card",
      type: "liability",
      icon: "card",
    });
  });

  it("throws an AccountAlreadyExistsError when the account already exists", async () => {
    const httpClient = { post: vi.fn() } as unknown as AxiosInstance;
    vi.mocked(httpClient.post).mockRejectedValue(axiosError(409));

    const repository = new HttpAccountRepository(httpClient);
    const promise = repository.create({ name: "Cash", type: "asset" });
    await expect(promise).rejects.toBeInstanceOf(AccountAlreadyExistsError);
  });

  it("throws an AccountValidationError on a bad create request", async () => {
    const httpClient = { post: vi.fn() } as unknown as AxiosInstance;
    vi.mocked(httpClient.post).mockRejectedValue(axiosError(400));

    const repository = new HttpAccountRepository(httpClient);
    const promise = repository.create({ name: "Cash", type: "asset" });
    await expect(promise).rejects.toBeInstanceOf(AccountValidationError);
  });

  it("finds an account by ID and maps it to a domain entity", async () => {
    const httpClient = { get: vi.fn() } as unknown as AxiosInstance;

    vi.mocked(httpClient.get).mockResolvedValue({
      data: {
        id: "account-123",
        name: "Cash",
        balance: "1000.00",
        created_at: "2024-01-01T00:00:00.000Z",
        updated_at: "2024-01-02T00:00:00.000Z",
      },
    });

    const repository = new HttpAccountRepository(httpClient);
    const result = await repository.findOne("account-123");

    expect(httpClient.get).toHaveBeenCalledWith("/accounts/account-123");
    expect(result).toBeInstanceOf(Account);
    expect(result.id).toBe("account-123");
    expect(result.name).toBe("Cash");
    expect(result.balance).toBe("1000.00");
    expect(result.createdAt).toEqual(new Date("2024-01-01T00:00:00.000Z"));
    expect(result.updatedAt).toEqual(new Date("2024-01-02T00:00:00.000Z"));
  });

  it("maps an account response without a balance to a safe zero balance", async () => {
    const httpClient = { get: vi.fn() } as unknown as AxiosInstance;
    vi.mocked(httpClient.get).mockResolvedValue({
      data: {
        id: "account-123",
        name: "Cash",
        type: "asset",
        icon: "cash",
        created_at: "2024-01-01T00:00:00.000Z",
        updated_at: "2024-01-02T00:00:00.000Z",
      },
    });

    const repository = new HttpAccountRepository(httpClient);
    const result = await repository.findOne("account-123");

    expect(result.balance).toBe("0");
    expect(result.type).toBe("asset");
    expect(result.icon).toBe("cash");
  });

  it("throws an AccountNotFoundError when the account does not exist", async () => {
    const httpClient = { get: vi.fn() } as unknown as AxiosInstance;
    vi.mocked(httpClient.get).mockRejectedValue(axiosError(404));

    const repository = new HttpAccountRepository(httpClient);
    const promise = repository.findOne("account-123");
    await expect(promise).rejects.toBeInstanceOf(AccountNotFoundError);
  });

  it("finds accounts and maps the page", async () => {
    const httpClient = { get: vi.fn() } as unknown as AxiosInstance;

    vi.mocked(httpClient.get).mockResolvedValue({
      data: {
        items: [
          {
            id: "account-123",
            name: "Cash",
            balance: "1000.00",
            created_at: "2024-01-01T00:00:00.000Z",
            updated_at: "2024-01-02T00:00:00.000Z",
          },
        ],
        next_cursor: "cursor-456",
      },
    });

    const repository = new HttpAccountRepository(httpClient);
    const result = await repository.find();

    expect(httpClient.get).toHaveBeenCalledWith("/accounts", { params: {} });
    expect(result.nextCursor).toBe("cursor-456");
    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toBeInstanceOf(Account);
    expect(result.items[0].id).toBe("account-123");
    expect(result.items[0].balance).toBe("1000.00");
  });

  it("passes query filters as request params", async () => {
    const httpClient = { get: vi.fn() } as unknown as AxiosInstance;
    vi.mocked(httpClient.get).mockResolvedValue({
      data: { items: [], next_cursor: null },
    });

    const repository = new HttpAccountRepository(httpClient);
    await repository.find({ name: "Cash", cursor: "cursor-456" });

    expect(httpClient.get).toHaveBeenCalledWith("/accounts", {
      params: {
        name: "Cash",
        cursor: "cursor-456",
      },
    });
  });

  it("patches an account name", async () => {
    const httpClient = { patch: vi.fn() } as unknown as AxiosInstance;
    vi.mocked(httpClient.patch).mockResolvedValue({});

    const repository = new HttpAccountRepository(httpClient);
    await repository.update("account-123", { name: "Wallet" });

    expect(httpClient.patch).toHaveBeenCalledWith("/accounts/account-123", {
      name: "Wallet",
    });
  });

  it("patches an account icon and clears it with null", async () => {
    const httpClient = { patch: vi.fn() } as unknown as AxiosInstance;
    vi.mocked(httpClient.patch).mockResolvedValue({});

    const repository = new HttpAccountRepository(httpClient);
    await repository.update("account-123", { icon: "bank" });
    await repository.update("account-123", { name: "Cash", icon: null });

    expect(httpClient.patch).toHaveBeenNthCalledWith(
      1,
      "/accounts/account-123",
      { icon: "bank" },
    );
    expect(httpClient.patch).toHaveBeenNthCalledWith(
      2,
      "/accounts/account-123",
      { name: "Cash", icon: null },
    );
  });

  it("throws an AccountAlreadyExistsError when updating to an existing name", async () => {
    const httpClient = { patch: vi.fn() } as unknown as AxiosInstance;
    vi.mocked(httpClient.patch).mockRejectedValue(axiosError(409));

    const repository = new HttpAccountRepository(httpClient);
    const promise = repository.update("account-123", { name: "Wallet" });
    await expect(promise).rejects.toBeInstanceOf(AccountAlreadyExistsError);
  });

  it("throws an AccountValidationError when updating with bad details", async () => {
    const httpClient = { patch: vi.fn() } as unknown as AxiosInstance;
    vi.mocked(httpClient.patch).mockRejectedValue(axiosError(400));

    const repository = new HttpAccountRepository(httpClient);
    const promise = repository.update("account-123", { name: "Wallet" });
    await expect(promise).rejects.toBeInstanceOf(AccountValidationError);
  });

  it("throws an AccountNotFoundError when the account does not exist", async () => {
    const httpClient = { patch: vi.fn() } as unknown as AxiosInstance;
    vi.mocked(httpClient.patch).mockRejectedValue(axiosError(404));

    const repository = new HttpAccountRepository(httpClient);
    const promise = repository.update("account-123", { name: "Wallet" });
    await expect(promise).rejects.toBeInstanceOf(AccountNotFoundError);
  });

  it("deletes an account", async () => {
    const httpClient = { delete: vi.fn() } as unknown as AxiosInstance;
    vi.mocked(httpClient.delete).mockResolvedValue({});

    const repository = new HttpAccountRepository(httpClient);
    await repository.delete("account-123");

    expect(httpClient.delete).toHaveBeenCalledWith("/accounts/account-123");
  });

  it("throws an AccountNotFoundError when deleting a missing or deleted account", async () => {
    const httpClient = { delete: vi.fn() } as unknown as AxiosInstance;
    vi.mocked(httpClient.delete).mockRejectedValue(axiosError(404));

    const repository = new HttpAccountRepository(httpClient);
    const promise = repository.delete("account-123");
    await expect(promise).rejects.toBeInstanceOf(AccountNotFoundError);
  });
});
