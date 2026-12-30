import { HomeFirstRun } from "./home-first-run";
import { HomeHeader } from "./home-header";
import { HomeHero } from "./home-hero";
import type { HomeView } from "./home-view-model";
import { RecentActivity } from "./recent-activity";

interface HomeLayoutProps {
  greeting: string;
  name: string;
  view: HomeView;
}

export const HomeLayout = ({ greeting, name, view }: HomeLayoutProps) => (
  <>
    <HomeHeader greeting={greeting} name={name} monthLabel={view.monthLabel} />
    {view.firstRun ? (
      <HomeFirstRun />
    ) : (
      view.hero && <HomeHero hero={view.hero} />
    )}
    <RecentActivity rows={view.recentActivity} />
  </>
);
