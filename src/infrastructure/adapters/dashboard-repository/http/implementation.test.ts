import { AxiosError, type AxiosInstance } from "axios";
import { describe, expect, it, vi } from "vitest";
import { HttpDashboardRepository } from "./implementation";

describe("HttpDashboardRepository", () => {
  it("reads live accounts and balances from GET /dashboard", async () => {
    const httpClient = { get: vi.fn() } as unknown as AxiosInstance;
    vi.mocked(httpClient.get).mockResolvedValue({
      data: {
        items: [
          {
            id: "cash-id",
            name: "Cash",
            type: "asset",
            icon: "cash",
            balance: "6500.00",
          },
          {
            id: "card-id",
            name: "Card",
            type: "liability",
            balance: "-1250.00",
          },
        ],
      },
    });

    const repository = new HttpDashboardRepository(httpClient);
    const result = await repository.find();

    expect(httpClient.get).toHaveBeenCalledWith("/dashboard");
    expect(result).toEqual([
      expect.objectContaining({
        id: "cash-id",
        name: "Cash",
        type: "asset",
        icon: "cash",
        balance: "6500.00",
      }),
      expect.objectContaining({
        id: "card-id",
        name: "Card",
        type: "liability",
        icon: undefined,
        balance: "-1250.00",
      }),
    ]);
  });

  it("propagates dashboard errors instead of returning a mocked zero balance", async () => {
    const httpClient = { get: vi.fn() } as unknown as AxiosInstance;
    const error = new AxiosError("Request failed with status code 500");
    vi.mocked(httpClient.get).mockRejectedValue(error);

    const repository = new HttpDashboardRepository(httpClient);
    await expect(repository.find()).rejects.toBe(error);
  });
});
