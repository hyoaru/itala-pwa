import { AccountBalance } from "@/domain/entities";
import { isAccountType } from "@/domain/value-objects";
import type { DashboardItemDTO } from "./dto";

export function toAccountBalance(data: DashboardItemDTO): AccountBalance {
  return new AccountBalance({
    id: data.id,
    name: data.name,
    balance: data.balance,
    type: isAccountType(data.type) ? data.type : undefined,
    icon: data.icon || undefined,
  });
}
