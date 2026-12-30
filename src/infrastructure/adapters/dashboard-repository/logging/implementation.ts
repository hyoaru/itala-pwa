import type { AccountBalance } from "@/domain/entities";
import type { DashboardRepository } from "@/application/ports/dashboard-repository";
import { logger } from "@/infrastructure/logger";

export class LoggingDashboardRepository implements DashboardRepository {
  private inner: DashboardRepository;

  public constructor(inner: DashboardRepository) {
    this.inner = inner;
  }

  public async find(): Promise<AccountBalance[]> {
    try {
      logger.debug("Finding dashboard");
      const result = await this.inner.find();
      logger.info("Dashboard found", { accounts: result.length });
      return result;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error(`Failed to find dashboard: ${message}`, undefined);
      throw error;
    }
  }
}
