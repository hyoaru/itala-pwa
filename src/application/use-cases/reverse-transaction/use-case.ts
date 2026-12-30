import type { TransactionRepository } from "@/application/ports/transaction-repository";
import type { UseCase } from "../interface";
import type { ReverseTransactionRequest } from "./request";
import type { ReverseTransactionResponse } from "./response";

export class ReverseTransaction implements UseCase<
  ReverseTransactionRequest,
  ReverseTransactionResponse
> {
  private repository: TransactionRepository;

  public constructor(repository: TransactionRepository) {
    this.repository = repository;
  }

  public async execute(
    request: ReverseTransactionRequest,
  ): Promise<ReverseTransactionResponse> {
    return await this.repository.reverse({
      id: request.id,
      originalOccurredAt: request.originalOccurredAt,
      occurredAt: request.occurredAt,
    });
  }
}
