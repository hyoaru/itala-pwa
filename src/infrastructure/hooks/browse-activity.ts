import { mockReversedActivityPairs } from "../adapters/mock/reversed-activity";
import type { ReversedActivityPairFixture } from "../adapters/mock/reversed-activity";

// Reversed read contract is pending backend ticket 09; this seam keeps the
// guide-17 fixture local until the read exists.
export const useBrowseReversedActivity = (): ReversedActivityPairFixture[] =>
  mockReversedActivityPairs();
