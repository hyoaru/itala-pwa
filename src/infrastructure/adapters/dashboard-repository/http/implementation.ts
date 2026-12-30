import type { AxiosInstance } from "axios";
import type { AccountBalance } from "@/domain/entities";
import type { DashboardRepository } from "@/application/ports/dashboard-repository";
import type { DashboardResponseDTO } from "./dto";
import { toAccountBalance } from "./mapper";

export class HttpDashboardRepository implements DashboardRepository {
  private httpClient: AxiosInstance;

  constructor(httpClient: AxiosInstance) {
    this.httpClient = httpClient;
  }

  public async find(): Promise<AccountBalance[]> {
    const response =
      await this.httpClient.get<DashboardResponseDTO>("/dashboard");
    return response.data.items.map(toAccountBalance);
  }
}
