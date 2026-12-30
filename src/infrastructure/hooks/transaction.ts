import type {
  CreateTransactionRequest,
  CreateTransactionResponse,
  DeleteTransactionRequest,
  DeleteTransactionResponse,
  FindReversedTransactionsRequest,
  FindTransactionRequest,
  FindTransactionResponse,
  FindTransactionsRequest,
  ReverseTransactionRequest,
  ReverseTransactionResponse,
  UpdateTransactionRequest,
  UpdateTransactionResponse,
} from "@/application/use-cases";
import {
  infiniteQueryOptions,
  mutationOptions,
  queryOptions,
  useQueryClient,
} from "@tanstack/react-query";
import { container } from "../container";
import { baseKey as accountBaseKey } from "./account";
import { dashboardBaseKey } from "./dashboard";

const baseKey = "transactions";

export const useTransactionActions = () => {
  const queryClient = useQueryClient();
  return {
    createTransaction: () =>
      mutationOptions({
        mutationKey: [baseKey],
        mutationFn: (
          request: CreateTransactionRequest,
        ): Promise<CreateTransactionResponse> => {
          return container.transaction.create.execute(request);
        },
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: [baseKey] });
          queryClient.invalidateQueries({ queryKey: [accountBaseKey] });
          queryClient.invalidateQueries({ queryKey: [dashboardBaseKey] });
        },
      }),
    findTransaction: (request: FindTransactionRequest) =>
      queryOptions({
        queryKey: [baseKey, request.id, request.occurredAt ?? null],
        queryFn: (): Promise<FindTransactionResponse> => {
          return container.transaction.findOne.execute(request);
        },
      }),
    findTransactionsInfinite: (request?: FindTransactionsRequest) =>
      infiniteQueryOptions({
        queryKey: [baseKey, request],
        queryFn: ({ pageParam }) =>
          container.transaction.find.execute({
            ...request,
            cursor: pageParam ?? undefined,
          }),
        initialPageParam: null as string | null,
        getNextPageParam: (lastPage) => lastPage.nextCursor,
      }),
    findReversedTransactionsInfinite: (
      request?: FindReversedTransactionsRequest,
    ) =>
      infiniteQueryOptions({
        queryKey: [baseKey, "reversed", request],
        queryFn: ({ pageParam }) =>
          container.transaction.findReversed.execute({
            ...request,
            cursor: pageParam ?? undefined,
          }),
        initialPageParam: null as string | null,
        getNextPageParam: (lastPage) => lastPage.nextCursor,
      }),
    updateTransaction: () =>
      mutationOptions({
        mutationFn: (
          request: UpdateTransactionRequest,
        ): Promise<UpdateTransactionResponse> => {
          return container.transaction.update.execute(request);
        },
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: [baseKey] });
          queryClient.invalidateQueries({ queryKey: [accountBaseKey] });
          queryClient.invalidateQueries({ queryKey: [dashboardBaseKey] });
        },
      }),
    deleteTransaction: () =>
      mutationOptions({
        mutationFn: (
          request: DeleteTransactionRequest,
        ): Promise<DeleteTransactionResponse> => {
          return container.transaction.delete.execute(request);
        },
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: [baseKey] });
          queryClient.invalidateQueries({ queryKey: [accountBaseKey] });
          queryClient.invalidateQueries({ queryKey: [dashboardBaseKey] });
        },
      }),
    reverseTransaction: () =>
      mutationOptions({
        mutationFn: (
          request: ReverseTransactionRequest,
        ): Promise<ReverseTransactionResponse> => {
          return container.transaction.reverse.execute(request);
        },
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: [baseKey] });
          queryClient.invalidateQueries({ queryKey: [accountBaseKey] });
          queryClient.invalidateQueries({ queryKey: [dashboardBaseKey] });
        },
      }),
  };
};
