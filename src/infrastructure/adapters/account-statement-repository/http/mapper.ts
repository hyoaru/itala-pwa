import { AccountStatementEntry } from "@/domain/entities";
import { toAccountDisplayMetadata } from "../../transaction-repository/http/mapper";
import type { StatementEntryDTO } from "./dto";

export function toAccountStatementEntry(
  data: StatementEntryDTO,
): AccountStatementEntry {
  return new AccountStatementEntry({
    id: data.id,
    transactionId: data.transaction_id,
    accountId: data.account_id,
    amount: String(data.amount),
    description: data.description,
    occurredAt: new Date(data.transaction_occurred_at),
    account: toAccountDisplayMetadata(data.account),
  });
}
