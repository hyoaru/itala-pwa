import type {
  AccountPage,
  AccountQuery,
  AccountRepository,
} from "@/application/ports/account-repository";
import { AccountNotFoundError } from "@/application/ports/account-repository";
import { AccountAlreadyExistsError } from "@/application/ports/account-repository/errors/account-already-exists";
import { Account } from "@/domain/entities";
import { mockAccounts } from "./seed";

export class MockAccountRepository implements AccountRepository {
  private accounts: Account[];
  private types: Map<string, string>;
  private nextId: number;

  public constructor() {
    this.accounts = mockAccounts();
    this.types = new Map([
      ["mock-cash", "asset"],
      ["mock-groceries", "expense"],
      ["mock-transport", "expense"],
      ["mock-salary", "income"],
    ]);
    this.nextId = 1;
  }

  public getAccountType(id: string): string | undefined {
    return this.types.get(id);
  }

  public async create(name: string): Promise<string> {
    const exists = this.accounts.some(
      (account) => account.name.toLowerCase() === name.trim().toLowerCase(),
    );
    if (exists) throw new AccountAlreadyExistsError(name);

    const id = `mock-account-${this.nextId++}`;
    const now = new Date();
    this.types.set(id, "asset");
    this.accounts.push(
      new Account({
        id,
        name: name.trim(),
        balance: "0",
        type: "asset",
        createdAt: now,
        updatedAt: now,
      }),
    );
    return id;
  }

  public async findOne(id: string): Promise<Account> {
    const account = this.accounts.find((item) => item.id === id);
    if (!account) throw new AccountNotFoundError(id);
    return account;
  }

  public async find(query?: AccountQuery): Promise<AccountPage> {
    let items = this.accounts;
    if (query?.name) {
      const needle = query.name.toLowerCase();
      items = items.filter((item) => item.name.toLowerCase().includes(needle));
    }
    return { items, nextCursor: null };
  }

  public async update(id: string, name: string): Promise<void> {
    const account = await this.findOne(id);
    const index = this.accounts.indexOf(account);
    this.accounts[index] = new Account({
      id: account.id,
      name: name.trim(),
      balance: account.balance,
      type: account.type,
      icon: account.icon,
      createdAt: account.createdAt,
      updatedAt: new Date(),
    });
  }

  public async delete(id: string): Promise<void> {
    const account = await this.findOne(id);
    this.accounts.splice(this.accounts.indexOf(account), 1);
    this.types.delete(id);
  }
}
