import { cn } from "@heroui/styles";
import { Link } from "@tanstack/react-router";

const DOCK_ITEMS = [
  {
    id: "home",
    label: "Home",
    to: "/dashboard",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        aria-hidden="true"
      >
        <path
          d="m3.5 10 8.5-7 8.5 7v9.5a1 1 0 0 1-1 1h-5.3v-6.2H9.8v6.2H4.5a1 1 0 0 1-1-1z"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    id: "browse",
    label: "Browse",
    to: "/transactions",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        aria-hidden="true"
      >
        <path d="M5 4.5h14A1.5 1.5 0 0 1 20.5 6v13a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19V6A1.5 1.5 0 0 1 5 4.5Z" />
        <path d="M7.5 9h9m-9 4h9m-9 4h5" />
      </svg>
    ),
  },
  {
    id: "record",
    label: "Record",
    to: "/transactions/new",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 8v8m-4-4h8" />
      </svg>
    ),
  },
] as const;

export type DockPage = (typeof DOCK_ITEMS)[number]["id"];

interface DockProps {
  active: DockPage;
  quietActive?: boolean;
}

export const Dock = ({ active, quietActive = false }: DockProps) => (
  <nav
    className={cn("it-dock screen-nav", quietActive && "it-dock--quiet-active")}
    aria-label="Main navigation"
  >
    {DOCK_ITEMS.map((item) => (
      <Link
        key={item.id}
        to={item.to}
        className="it-dock__item"
        aria-current={active === item.id ? "page" : undefined}
      >
        {item.icon}
        {item.label}
      </Link>
    ))}
  </nav>
);
