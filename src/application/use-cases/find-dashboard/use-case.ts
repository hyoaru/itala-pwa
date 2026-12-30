import type { DashboardRepository } from "@/application/ports/dashboard-repository";
import type { UseCase } from "../interface";
import type { FindDashboardRequest } from "./request";
import type { FindDashboardResponse } from "./response";

export class FindDashboard implements UseCase<
  FindDashboardRequest | undefined,
  FindDashboardResponse
> {
  private repository: DashboardRepository;

  public constructor(repository: DashboardRepository) {
    this.repository = repository;
  }

  public async execute(
    _request?: FindDashboardRequest,
  ): Promise<FindDashboardResponse> {
    return await this.repository.find();
  }
}
