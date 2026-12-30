import { AsyncBoundary } from "../ui/async-boundary";
import { BrowseContent } from "./browse-content";
import type { BrowseTab } from "./browse-accounts-view-model";
import { BrowseLoading } from "./browse-loading";
import { BrowseShell } from "./browse-shell";
import {
  formatBrowseMonthLabel,
  formatBrowseMonthName,
} from "./browse-view-model";

interface BrowseScreenProps {
  recordedMessage?: string;
  initialTab?: BrowseTab;
}

export const BrowseScreen = ({
  recordedMessage,
  initialTab,
}: BrowseScreenProps) => {
  const now = new Date();

  return (
    <BrowseShell>
      <AsyncBoundary
        fallback={
          <BrowseLoading
            initialTab={initialTab}
            monthLabel={formatBrowseMonthLabel(now)}
            monthName={formatBrowseMonthName(now)}
          />
        }
      >
        <BrowseContent
          recordedMessage={recordedMessage}
          initialTab={initialTab}
        />
      </AsyncBoundary>
    </BrowseShell>
  );
};
