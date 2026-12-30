import type { AccountType } from "@/domain/value-objects";

export type CreateAccountRequest = {
  name: string;
  type: AccountType;
  icon?: string;
};
