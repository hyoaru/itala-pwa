import { LOADING_COPY } from "../state-copy";
import { SkeletonList } from "../ui/skeleton";
import { HOME_SKELETON_ROWS } from "../ui/skeleton-rows";
import { HomeHeader } from "./home-header";

interface HomeLoadingProps {
  greeting: string;
  name: string;
  monthLabel: string;
}

export const HomeLoading = ({
  greeting,
  name,
  monthLabel,
}: HomeLoadingProps) => (
  <div className="home-loading-region" aria-busy="true">
    <p className="it-visually-hidden" role="status" aria-live="polite">
      {LOADING_COPY.home}
    </p>
    <HomeHeader greeting={greeting} name={name} monthLabel={monthLabel} />
    <div className="it-skeleton it-sk-hero" aria-hidden="true" />
    <div className="home-section-heading">
      <h2 className="section-title">Recent activity</h2>
      <span className="home-section-link" aria-hidden="true">
        See all
      </span>
    </div>
    <SkeletonList
      ariaLabel="Loading recent activity"
      rows={HOME_SKELETON_ROWS}
    />
  </div>
);
