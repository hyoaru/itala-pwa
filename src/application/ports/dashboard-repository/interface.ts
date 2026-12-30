import type { AccountBalance } from "@/domain/entities";

export interface DashboardRepository {
  find(): Promise<AccountBalance[]>;
}
