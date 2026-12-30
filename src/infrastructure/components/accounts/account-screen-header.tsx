import { Link } from "@tanstack/react-router";

const BackIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    aria-hidden="true"
  >
    <path d="m14.5 5-7 7 7 7" />
  </svg>
);

interface AccountScreenHeaderProps {
  title: string;
}

export const AccountScreenHeader = ({ title }: AccountScreenHeaderProps) => (
  <div className="screen-head form-heading">
    <h1 className="page-title">{title}</h1>
    <Link
      to="/transactions"
      className="icon-button"
      aria-label="Back to accounts"
    >
      <BackIcon />
    </Link>
  </div>
);
