import type {
  AccountStatementPage,
  AccountStatementQuery,
  AccountStatementRepository,
} from "@/application/ports/account-statement-repository";
import { logger } from "@/infrastructure/logger";

export class LoggingAccountStatementRepository implements AccountStatementRepository {
  private inner: AccountStatementRepository;

  public constructor(inner: AccountStatementRepository) {
    this.inner = inner;
  }

  public async findEntries(
    accountId: string,
    query?: AccountStatementQuery,
  ): Promise<AccountStatementPage> {
    try {
      logger.debug("Finding account statement entries", { accountId, query });
      const result = await this.inner.findEntries(accountId, query);
      logger.info("Account statement entries found", {
        accountId,
        entries: result.items.length,
      });
      return result;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      logger.warn(`Failed to find account statement entries: ${message}`, {
        accountId,
        query,
      });
      throw error;
    }
  }
}
