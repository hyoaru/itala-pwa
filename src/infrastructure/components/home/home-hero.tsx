import type { HomeHeroView } from "./home-view-model";

interface HomeHeroProps {
  hero: HomeHeroView;
}

export const HomeHero = ({ hero }: HomeHeroProps) => (
  <section
    className="it-card it-card--hero home-hero"
    aria-label={`${hero.accountName} account balance, ${hero.balanceLabel}`}
  >
    <div className="it-card__top">
      <span>{hero.accountName}</span>
      <span>{hero.typeLabel}</span>
    </div>
    <p className="it-card__figure display">{hero.balanceLabel}</p>
    <span className="it-card__label">What you have, at a glance.</span>
    <div className="it-card__foot">
      <span>Across your accounts</span>
      <strong>{hero.contextLabel}</strong>
    </div>
  </section>
);
