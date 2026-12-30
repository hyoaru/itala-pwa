import type { ReactNode } from "react";
import { Dock } from "../ui/dock";

interface BrowseShellProps {
  children: ReactNode;
}

export const BrowseShell = ({ children }: BrowseShellProps) => (
  <div className="browse-screen">
    <div className="browse-scroll">
      <div className="browse-pad">{children}</div>
    </div>
    <Dock active="browse" quietActive />
  </div>
);
