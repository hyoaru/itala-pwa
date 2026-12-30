import type { DashboardRepository } from "@/application/ports/dashboard-repository";
import { AccountBalance } from "@/domain/entities";
import type { MockAccountRepository } from "./account-repository";

export class MockDashboardRepository implements DashboardRepository {
  private accounts: MockAccountRepository;

  public constructor(accounts: MockAccountRepository) {
    this.accounts = accounts;
  }

  public async find(): Promise<AccountBalance[]> {
    const page = await this.accounts.find();
    return page.items.map(
      (account) =>
        new AccountBalance({
          id: account.id,
          name: account.name,
          balance: account.balance,
          type: account.type,
          icon: account.icon,
        }),
    );
  }
}
