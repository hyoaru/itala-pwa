import { AsyncBoundary } from "../ui/async-boundary";
import { Dock } from "../ui/dock";
import { BrowseContent } from "./browse-content";

interface BrowseScreenProps {
  recordedMessage?: string;
}

export const BrowseScreen = ({ recordedMessage }: BrowseScreenProps) => (
  <div className="browse-screen">
    <div className="browse-scroll">
      <div className="browse-pad">
        <AsyncBoundary classNames={{ base: "browse-loading" }}>
          <BrowseContent recordedMessage={recordedMessage} />
        </AsyncBoundary>
      </div>
    </div>
    <Dock active="browse" quietActive />
  </div>
);
