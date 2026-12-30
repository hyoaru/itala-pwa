import type { AccountStatementRepository } from "@/application/ports/account-statement-repository";
import type { UseCase } from "../interface";
import type { FindAccountEntriesRequest } from "./request";
import type { FindAccountEntriesResponse } from "./response";

export class FindAccountEntries implements UseCase<
  FindAccountEntriesRequest,
  FindAccountEntriesResponse
> {
  private repository: AccountStatementRepository;

  public constructor(repository: AccountStatementRepository) {
    this.repository = repository;
  }

  public async execute(
    request: FindAccountEntriesRequest,
  ): Promise<FindAccountEntriesResponse> {
    return await this.repository.findEntries(request.accountId, {
      limit: request.limit,
      cursor: request.cursor,
    });
  }
}
