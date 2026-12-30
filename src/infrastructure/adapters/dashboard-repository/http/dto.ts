export interface DashboardItemDTO {
  id: string;
  name: string;
  type?: string;
  icon?: string | null;
  balance: string;
}

export interface DashboardResponseDTO {
  items: DashboardItemDTO[];
}
