import { AsyncBoundary } from "../ui/async-boundary";
import { Dock } from "../ui/dock";
import { HomeContent } from "./home-content";

export const HomeScreen = () => (
  <div className="home-screen">
    <div className="home-scroll">
      <div className="home-pad">
        <AsyncBoundary classNames={{ base: "home-loading" }}>
          <HomeContent />
        </AsyncBoundary>
      </div>
    </div>
    <Dock active="home" />
  </div>
);
