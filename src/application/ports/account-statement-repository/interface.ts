import type { AccountStatementEntry } from "@/domain/entities";

export interface AccountStatementQuery {
  limit?: number;
  cursor?: string;
}

export interface AccountStatementPage {
  items: AccountStatementEntry[];
  nextCursor: string | null;
}

export interface AccountStatementRepository {
  findEntries(
    accountId: string,
    query?: AccountStatementQuery,
  ): Promise<AccountStatementPage>;
}
