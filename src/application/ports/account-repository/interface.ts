import type { Account } from "@/domain/entities";
import type { AccountType } from "@/domain/value-objects";

export interface AccountQuery {
  name?: string;
  cursor?: string;
}

export interface AccountPage {
  items: Account[];
  nextCursor: string | null;
}

export interface CreateAccountInput {
  name: string;
  type: AccountType;
  icon?: string;
}

export interface UpdateAccountInput {
  name?: string;
  icon?: string | null;
}

export interface AccountRepository {
  create(input: CreateAccountInput): Promise<string>;
  findOne(id: string): Promise<Account>;
  find(query?: AccountQuery): Promise<AccountPage>;
  update(id: string, input: UpdateAccountInput): Promise<void>;
  delete(id: string): Promise<void>;
}
