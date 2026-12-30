import type {
  AccountStatementPage,
  AccountStatementQuery,
  AccountStatementRepository,
} from "@/application/ports/account-statement-repository";
import { LoggingAccountStatementRepository } from "../logging";

export class DecoratedAccountStatementRepository implements AccountStatementRepository {
  private inner: AccountStatementRepository;

  public constructor(inner: AccountStatementRepository) {
    this.inner = new LoggingAccountStatementRepository(inner);
  }

  public async findEntries(
    accountId: string,
    query?: AccountStatementQuery,
  ): Promise<AccountStatementPage> {
    return this.inner.findEntries(accountId, query);
  }
}
