import type { AccountStatementQuery } from "@/application/ports/account-statement-repository";

export type FindAccountEntriesRequest = AccountStatementQuery & {
  accountId: string;
};
