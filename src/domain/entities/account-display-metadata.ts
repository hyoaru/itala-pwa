import type { AccountType } from "@/domain/value-objects";

export interface AccountDisplayMetadata {
  id: string;
  name: string;
  type: AccountType;
  icon?: string;
}
