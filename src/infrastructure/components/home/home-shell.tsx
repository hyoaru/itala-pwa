import type { ReactNode } from "react";
import { Dock } from "../ui/dock";

interface HomeShellProps {
  children: ReactNode;
}

export const HomeShell = ({ children }: HomeShellProps) => (
  <div className="home-screen">
    <div className="home-scroll">
      <div className="home-pad">{children}</div>
    </div>
    <Dock active="home" />
  </div>
);
