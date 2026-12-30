import type { TransactionRepository } from "@/application/ports/transaction-repository";
import type { UseCase } from "../interface";
import type { FindReversedTransactionsRequest } from "./request";
import type { FindReversedTransactionsResponse } from "./response";

export class FindReversedTransactions implements UseCase<
  FindReversedTransactionsRequest | undefined,
  FindReversedTransactionsResponse
> {
  private repository: TransactionRepository;

  public constructor(repository: TransactionRepository) {
    this.repository = repository;
  }

  public async execute(
    request?: FindReversedTransactionsRequest,
  ): Promise<FindReversedTransactionsResponse> {
    return await this.repository.findReversed(request);
  }
}
