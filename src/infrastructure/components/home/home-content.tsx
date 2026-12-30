import { useAuthenticationSessionContext } from "@/infrastructure/contexts/authentication-session";
import {
  useAccountActions,
  useGreeting,
  useTransactionActions,
} from "@/infrastructure/hooks";
import { useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { HomeHeader } from "./home-header";
import { HomeHero } from "./home-hero";
import { buildHomeView } from "./home-view-model";
import { RecentActivity } from "./recent-activity";

export const HomeContent = () => {
  const { user } = useAuthenticationSessionContext();
  const greeting = useGreeting();
  const { findAccountsInfinite } = useAccountActions();
  const { findTransactionsInfinite } = useTransactionActions();
  const { data: accountsData } = useSuspenseInfiniteQuery(
    findAccountsInfinite(),
  );
  const { data: transactionsData } = useSuspenseInfiniteQuery(
    findTransactionsInfinite(),
  );

  const accounts = accountsData.pages.flatMap((page) => page.items);
  const transactions = transactionsData.pages.flatMap((page) => page.items);
  const view = buildHomeView(accounts, transactions);

  return (
    <>
      <HomeHeader
        greeting={greeting}
        name={user?.firstName ?? "Jiya"}
        monthLabel={view.monthLabel}
      />
      {view.hero && <HomeHero hero={view.hero} />}
      <RecentActivity rows={view.recentActivity} />
    </>
  );
};
