import { mockAccountActivityCopy } from "../adapters/mock/account-activity";

// Ticket 04 will replace this local fixture with the L3 account statement read.
export const useBrowseAccountActivity = (): Record<string, string> =>
  mockAccountActivityCopy();
