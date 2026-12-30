import type {
  AccountPage,
  AccountQuery,
  AccountRepository,
  CreateAccountInput,
  UpdateAccountInput,
} from "@/application/ports/account-repository";
import {
  AccountAlreadyExistsError,
  AccountNotFoundError,
  AccountValidationError,
} from "@/application/ports/account-repository";
import { Account, type AccountDisplayMetadata } from "@/domain/entities";
import { isAccountType } from "@/domain/value-objects";
import { mockAccounts } from "./seed";

const normalizeName = (name: string): string =>
  name.normalize("NFKC").trim().toLowerCase();

export class MockAccountRepository implements AccountRepository {
  private accounts: Account[];
  private types: Map<string, string>;
  private deletedIds: Set<string>;
  private nextId: number;

  public constructor(accounts: Account[] = mockAccounts()) {
    this.accounts = accounts;
    this.types = new Map([
      ["mock-cash", "asset"],
      ["mock-groceries", "expense"],
      ["mock-transport", "expense"],
      ["mock-salary", "income"],
    ]);
    this.deletedIds = new Set();
    this.nextId = 1;
  }

  public getAccountType(id: string): string | undefined {
    return this.types.get(id);
  }

  public getDisplayAccount(id: string): AccountDisplayMetadata | undefined {
    const account = this.accounts.find((item) => item.id === id);
    if (!account) return undefined;
    return {
      id: account.id,
      name: account.name,
      type: account.type ?? "asset",
      icon: account.icon,
    };
  }

  private liveAccounts(): Account[] {
    return this.accounts.filter((account) => !this.deletedIds.has(account.id));
  }

  private findLive(id: string): Account {
    const account = this.accounts.find(
      (item) => item.id === id && !this.deletedIds.has(id),
    );
    if (!account) throw new AccountNotFoundError(id);
    return account;
  }

  public async create(input: CreateAccountInput): Promise<string> {
    const name = input.name.trim();
    if (!name) {
      throw new AccountValidationError("Add a name for this account.");
    }
    if (!isAccountType(input.type)) {
      throw new AccountValidationError("Choose an account type.");
    }

    const normalized = normalizeName(name);
    const exists = this.liveAccounts().some(
      (account) => normalizeName(account.name) === normalized,
    );
    if (exists) throw new AccountAlreadyExistsError(name);

    const id = `mock-account-${this.nextId++}`;
    const now = new Date();
    this.types.set(id, input.type);
    this.accounts.push(
      new Account({
        id,
        name,
        balance: "0",
        type: input.type,
        icon: input.icon || undefined,
        createdAt: now,
        updatedAt: now,
      }),
    );
    return id;
  }

  public async findOne(id: string): Promise<Account> {
    return this.findLive(id);
  }

  public async find(query?: AccountQuery): Promise<AccountPage> {
    let items = this.liveAccounts();
    if (query?.name) {
      const needle = query.name.toLowerCase();
      items = items.filter((item) => item.name.toLowerCase().includes(needle));
    }
    return { items, nextCursor: null };
  }

  public async update(id: string, input: UpdateAccountInput): Promise<void> {
    const account = this.findLive(id);
    const index = this.accounts.indexOf(account);

    let name = account.name;
    if (input.name !== undefined) {
      name = input.name.trim();
      if (!name) {
        throw new AccountValidationError("Add a name for this account.");
      }
      const normalized = normalizeName(name);
      const collision = this.liveAccounts().some(
        (item) => item.id !== id && normalizeName(item.name) === normalized,
      );
      if (collision) throw new AccountAlreadyExistsError(name);
    }

    const icon =
      input.icon === undefined
        ? account.icon
        : input.icon && input.icon.trim() !== ""
          ? input.icon
          : undefined;

    this.accounts[index] = new Account({
      id: account.id,
      name,
      balance: account.balance,
      type: account.type,
      icon,
      createdAt: account.createdAt,
      updatedAt: new Date(),
    });
  }

  public async delete(id: string): Promise<void> {
    this.findLive(id);
    this.deletedIds.add(id);
  }
}
