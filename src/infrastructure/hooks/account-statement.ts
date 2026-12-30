import type { FindAccountEntriesRequest } from "@/application/use-cases";
import { infiniteQueryOptions } from "@tanstack/react-query";
import { container } from "../container";

export const useAccountStatement = () => ({
  findAccountEntriesInfinite: (
    accountId: string,
    request?: Omit<FindAccountEntriesRequest, "accountId">,
  ) =>
    infiniteQueryOptions({
      queryKey: ["accounts", accountId, "entries", request],
      queryFn: ({ pageParam }) =>
        container.accountStatement.findEntries.execute({
          accountId,
          ...request,
          cursor: pageParam ?? undefined,
        }),
      initialPageParam: null as string | null,
      getNextPageParam: (lastPage) => lastPage.nextCursor,
    }),
});
