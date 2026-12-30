import { describe, expect, it, vi } from "vitest";
import type { TransactionRepository } from "@/application/ports/transaction-repository";
import { ReverseTransaction } from "./use-case";

describe("ReverseTransaction use case", () => {
  it("threads original lookup occurred_at and reversal occurred_at to the repository", async () => {
    const repository = {
      reverse: vi.fn().mockResolvedValue({ id: "reversal-1" }),
    } as unknown as TransactionRepository;
    const useCase = new ReverseTransaction(repository);

    const result = await useCase.execute({
      id: "txn-1",
      originalOccurredAt: "2026-11-20T00:00:00.000Z",
      occurredAt: "2026-11-22T00:00:00.000Z",
    });

    expect(result).toEqual({ id: "reversal-1" });
    expect(repository.reverse).toHaveBeenCalledWith({
      id: "txn-1",
      originalOccurredAt: "2026-11-20T00:00:00.000Z",
      occurredAt: "2026-11-22T00:00:00.000Z",
    });
  });
});
