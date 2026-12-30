import type { AccountBalance } from "@/domain/entities";
import type { DashboardRepository } from "@/application/ports/dashboard-repository";
import { LoggingDashboardRepository } from "../logging";

export class DecoratedDashboardRepository implements DashboardRepository {
  private inner: DashboardRepository;

  public constructor(inner: DashboardRepository) {
    this.inner = new LoggingDashboardRepository(inner);
  }

  public async find(): Promise<AccountBalance[]> {
    return this.inner.find();
  }
}
