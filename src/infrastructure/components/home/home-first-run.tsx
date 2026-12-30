import { Link } from "@tanstack/react-router";

export const HomeFirstRun = () => (
  <>
    <section
      className="it-card it-card--hero it-card--hero--empty home-first-run"
      aria-label="Start with an account"
    >
      <div className="it-card__top">
        <span>Your money</span>
        <span>First step</span>
      </div>
      <p className="home-first-run__title">Start with an account</p>
      <span className="it-card__label">
        A place to record what comes in and goes out.
      </span>
    </section>
    <Link to="/accounts/new" className="it-btn it-btn--hero home-first-action">
      + New account
    </Link>
  </>
);
