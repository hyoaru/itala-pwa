import { AccountValidationError } from "@/application/ports/account-repository";
import type {
  AccountStatementPage,
  AccountStatementQuery,
  AccountStatementRepository,
} from "@/application/ports/account-statement-repository";
import { AccountStatementEntry } from "@/domain/entities";
import type { MockAccountRepository } from "./account-repository";
import type { MockTransactionRepository } from "./transaction-repository";

export class MockAccountStatementRepository implements AccountStatementRepository {
  private accounts: MockAccountRepository;
  private transactions: MockTransactionRepository;

  public constructor(
    accounts: MockAccountRepository,
    transactions: MockTransactionRepository,
  ) {
    this.accounts = accounts;
    this.transactions = transactions;
  }

  public async findEntries(
    accountId: string,
    query?: AccountStatementQuery,
  ): Promise<AccountStatementPage> {
    // Mirrors backend 404 for missing or deleted accounts.
    await this.accounts.findOne(accountId);

    const limit = query?.limit ?? 40;
    if (!Number.isInteger(limit) || limit < 1 || limit > 40) {
      throw new AccountValidationError("limit must be between 1 and 40");
    }
    let offset = 0;
    if (query?.cursor) {
      if (!/^\d+$/.test(query.cursor)) {
        throw new AccountValidationError("invalid cursor");
      }
      offset = Number(query.cursor);
    }

    const account = this.accounts.getDisplayAccount(accountId);
    const live = this.transactions
      .snapshot()
      .filter(
        (item) =>
          !item.reversedAt &&
          !item.reversedByTransactionId &&
          !item.reversesTransactionId,
      );

    const entries = live
      .flatMap((transaction) =>
        (transaction.postings ?? []).flatMap((posting, index) => {
          if (posting.accountId !== accountId) return [];
          return [
            new AccountStatementEntry({
              id: `entry-${transaction.id}-${accountId}-${index}`,
              transactionId: transaction.id,
              accountId,
              amount: posting.amount,
              description: transaction.description,
              occurredAt: transaction.occurredAt,
              account,
            }),
          ];
        }),
      )
      .sort((left, right) => {
        const diff = right.occurredAt.getTime() - left.occurredAt.getTime();
        return diff !== 0 ? diff : right.id.localeCompare(left.id);
      });

    const page = entries.slice(offset, offset + limit);
    const nextOffset = offset + page.length;
    return {
      items: page,
      nextCursor: nextOffset < entries.length ? String(nextOffset) : null,
    };
  }
}
