import { Account } from "@/domain/entities";
import { isAccountType } from "@/domain/value-objects";
import type { FindItem } from "./dto";

export function toAccount(data: FindItem): Account {
  return new Account({
    id: data.id,
    name: data.name,
    balance: data.balance ?? "0",
    type: isAccountType(data.type) ? data.type : undefined,
    icon: data.icon || undefined,
    createdAt: new Date(data.created_at),
    updatedAt: new Date(data.updated_at),
  });
}
