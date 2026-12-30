import { AsyncBoundary } from "../ui/async-boundary";
import { Dock } from "../ui/dock";
import { BrowseContent } from "./browse-content";
import type { BrowseTab } from "./browse-accounts-view-model";

interface BrowseScreenProps {
  recordedMessage?: string;
  initialTab?: BrowseTab;
}

export const BrowseScreen = ({
  recordedMessage,
  initialTab,
}: BrowseScreenProps) => (
  <div className="browse-screen">
    <div className="browse-scroll">
      <div className="browse-pad">
        <AsyncBoundary classNames={{ base: "browse-loading" }}>
          <BrowseContent
            recordedMessage={recordedMessage}
            initialTab={initialTab}
          />
        </AsyncBoundary>
      </div>
    </div>
    <Dock active="browse" quietActive />
  </div>
);
