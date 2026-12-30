import type { Transaction } from "@/domain/entities";
import { useQuery } from "@tanstack/react-query";
import { mockAccountActivityCopy } from "../adapters/mock/account-activity";
import { container } from "../container";

export interface BrowseAccountActivity {
  entries: readonly Transaction[];
  fallbackCopy: string;
  isLoading: boolean;
}

// Reads the existing per-account transaction query. Swap the queryFn to the L3
// `GET /accounts/{id}/entries` read once backend ticket 04 lands. The guide-13
// fixture only fills accounts whose live entries are unavailable/empty.
export const useBrowseAccountActivity = (
  accountId: string | null,
): BrowseAccountActivity => {
  const query = useQuery({
    queryKey: ["transactions", "account-activity", accountId],
    queryFn: () =>
      container.transaction.find.execute(accountId ? { accountId } : {}),
    enabled: accountId != null,
  });
  const fallbackCopy = accountId
    ? (mockAccountActivityCopy()[accountId] ?? "")
    : "";

  return {
    entries: accountId ? (query.data?.items ?? []) : [],
    fallbackCopy,
    isLoading: accountId != null && query.isPending,
  };
};
