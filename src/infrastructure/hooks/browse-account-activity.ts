import type { AccountStatementEntry } from "@/domain/entities";
import { useInfiniteQuery } from "@tanstack/react-query";
import { mockAccountActivityCopy } from "../adapters/mock/account-activity";
import { useAccountStatement } from "./account-statement";

export interface BrowseAccountActivity {
  entries: readonly AccountStatementEntry[];
  fallbackCopy: string;
  isLoading: boolean;
}

// Reads the L3 account statement (`GET /accounts/{id}/entries`) for the account
// preview's recent activity. The guide-13 fixture only fills accounts whose live
// entries are unavailable/empty.
export const useBrowseAccountActivity = (
  accountId: string | null,
): BrowseAccountActivity => {
  const { findAccountEntriesInfinite } = useAccountStatement();
  const query = useInfiniteQuery({
    ...findAccountEntriesInfinite(accountId ?? ""),
    enabled: accountId != null,
  });
  const fallbackCopy = accountId
    ? (mockAccountActivityCopy()[accountId] ?? "")
    : "";
  const entries = accountId
    ? (query.data?.pages.flatMap((page) => page.items) ?? [])
    : [];

  return {
    entries,
    fallbackCopy,
    isLoading: accountId != null && query.isPending,
  };
};
