import { cn } from "@heroui/styles";
import type { ReactNode } from "react";
import type { AccountIconKey } from "./account-icon-key";

const ICONS: Record<AccountIconKey, ReactNode> = {
  wallet: (
    <>
      <rect x="3.5" y="6.5" width="17" height="12" rx="2.5" />
      <path d="M20 10.5h-4a1.75 1.75 0 0 0 0 3.5h4" />
      <path d="M15.8 12.25h.01" />
    </>
  ),
  cash: (
    <>
      <rect x="3" y="6.5" width="18" height="11" rx="2.5" />
      <circle cx="12" cy="12" r="2.3" />
      <path d="M6.5 12h.01M17.5 12h.01" />
    </>
  ),
  bank: (
    <>
      <path d="m4 9.5 8-4.5 8 4.5" />
      <path d="M5.5 10h13" />
      <path d="M7 10.5V17M10.3 10.5V17M13.7 10.5V17M17 10.5V17" />
      <path d="M4.5 19.5h15" />
    </>
  ),
  card: (
    <>
      <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
      <path d="M3 10h18" />
      <path d="M7 15h3" />
    </>
  ),
  briefcase: (
    <>
      <rect x="3.5" y="7" width="17" height="12" rx="2.5" />
      <path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7" />
      <path d="M3.5 12.5h17" />
      <path d="M12 12.5V14" />
    </>
  ),
  basket: (
    <>
      <path d="M4 10h16l-1.6 8.1a1.6 1.6 0 0 1-1.6 1.3H7.2a1.6 1.6 0 0 1-1.6-1.3z" />
      <path d="M8.5 10 10.5 4M15.5 10 13.5 4" />
      <path d="M9.5 13.5v3M14.5 13.5v3" />
    </>
  ),
  bus: (
    <>
      <rect x="4.5" y="4" width="15" height="16" rx="3" />
      <path d="M4.5 11h15" />
      <path d="M8 20v1.5M16 20v1.5" />
      <circle cx="8.3" cy="15.5" r=".9" />
      <circle cx="15.7" cy="15.5" r=".9" />
      <path d="M8 7.5h8" />
    </>
  ),
  home: (
    <path
      d="m3.5 10 8.5-7 8.5 7v9.5a1 1 0 0 1-1 1h-5.3v-6.2H9.8v6.2H4.5a1 1 0 0 1-1-1z"
      strokeLinejoin="round"
    />
  ),
  receipt: (
    <>
      <path d="M6.5 3.5h11v17l-2.2-1.4-2.2 1.4-2.2-1.4-2.2 1.4-2.2-1.4z" />
      <path d="M9.5 8h5M9.5 11.5h5M9.5 15h3" />
    </>
  ),
  tag: (
    <>
      <path d="M11.6 4H19a1 1 0 0 1 1 1v7.4a1 1 0 0 1-.3.7l-6.6 6.6a1.5 1.5 0 0 1-2.1 0l-6.7-6.7a1.5 1.5 0 0 1 0-2.1l6.6-6.6a1 1 0 0 1 .7-.3Z" />
      <circle cx="16.3" cy="7.7" r="1.2" />
    </>
  ),
};

interface AccountIconProps {
  icon: AccountIconKey;
  size?: "md" | "sm";
  label?: string;
  className?: string;
}

export const AccountIcon = ({
  icon,
  size = "md",
  label,
  className,
}: AccountIconProps) => {
  const isStandalone = label != null;

  return (
    <span
      className={cn(
        "it-account-icon",
        size === "sm" && "it-account-icon--sm",
        className,
      )}
      role={isStandalone ? "img" : undefined}
      aria-label={label}
      aria-hidden={isStandalone ? undefined : true}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {ICONS[icon]}
      </svg>
    </span>
  );
};
