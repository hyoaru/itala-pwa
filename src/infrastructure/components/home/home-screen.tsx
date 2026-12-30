import { useAuthenticationSessionContext } from "@/infrastructure/contexts/authentication-session";
import { useGreeting } from "@/infrastructure/hooks";
import { AsyncBoundary } from "../ui/async-boundary";
import { HomeContent } from "./home-content";
import { HomeLoading } from "./home-loading";
import { HomeShell } from "./home-shell";
import { formatHomeMonthLabel } from "./home-view-model";

export const HomeScreen = () => {
  const { user } = useAuthenticationSessionContext();
  const greeting = useGreeting();

  return (
    <HomeShell>
      <AsyncBoundary
        fallback={
          <HomeLoading
            greeting={greeting}
            name={user?.firstName ?? "Jiya"}
            monthLabel={formatHomeMonthLabel(new Date())}
          />
        }
      >
        <HomeContent />
      </AsyncBoundary>
    </HomeShell>
  );
};
