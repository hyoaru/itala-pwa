import { queryOptions } from "@tanstack/react-query";
import { container } from "../container";

export const dashboardBaseKey = "dashboard";

export const useDashboardActions = () => ({
  findDashboard: () =>
    queryOptions({
      queryKey: [dashboardBaseKey],
      queryFn: () => container.dashboard.find.execute(),
    }),
});
