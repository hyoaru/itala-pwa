import { useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { useTransactionActions } from "./transaction";

export const useBrowseReversedActivity = () => {
  const { findReversedTransactionsInfinite } = useTransactionActions();
  return useSuspenseInfiniteQuery(findReversedTransactionsInfinite());
};
