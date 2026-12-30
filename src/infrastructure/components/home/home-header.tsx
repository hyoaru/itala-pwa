interface HomeHeaderProps {
  greeting: string;
  name: string;
  monthLabel: string;
}

export const HomeHeader = ({ greeting, name, monthLabel }: HomeHeaderProps) => (
  <header>
    <div className="home-brand-row">
      <span className="home-wordmark">Itala</span>
      <span className="home-month-note">{monthLabel}</span>
    </div>
    <p className="home-greeting">
      {greeting}, {name}
    </p>
    <h1 className="page-title">A clear start to your day.</h1>
  </header>
);
