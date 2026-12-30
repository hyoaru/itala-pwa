import { AsyncBoundary } from "../ui/async-boundary";
import { Dock } from "../ui/dock";
import { BrowseContent } from "./browse-content";

export const BrowseScreen = () => (
  <div className="browse-screen">
    <div className="browse-scroll">
      <div className="browse-pad">
        <AsyncBoundary classNames={{ base: "browse-loading" }}>
          <BrowseContent />
        </AsyncBoundary>
      </div>
    </div>
    <Dock active="browse" quietActive />
  </div>
);
