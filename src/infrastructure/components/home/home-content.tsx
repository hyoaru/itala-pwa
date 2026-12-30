import { useAuthenticationSessionContext } from "@/infrastructure/contexts/authentication-session";
import {
  useDashboardActions,
  useGreeting,
  useTransactionActions,
} from "@/infrastructure/hooks";
import {
  useSuspenseInfiniteQuery,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { HomeLayout } from "./home-layout";
import { buildHomeView } from "./home-view-model";

export const HomeContent = () => {
  const { user } = useAuthenticationSessionContext();
  const greeting = useGreeting();
  const { findDashboard } = useDashboardActions();
  const { findTransactionsInfinite } = useTransactionActions();
  const { data: dashboard } = useSuspenseQuery(findDashboard());
  const { data: transactionsData } = useSuspenseInfiniteQuery(
    findTransactionsInfinite(),
  );

  const transactions = transactionsData.pages.flatMap((page) => page.items);
  const view = buildHomeView(dashboard, transactions);

  return (
    <HomeLayout
      greeting={greeting}
      name={user?.firstName ?? "Jiya"}
      view={view}
    />
  );
};
