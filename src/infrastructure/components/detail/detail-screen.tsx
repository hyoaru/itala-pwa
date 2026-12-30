import {
  TransactionAlreadyReversedError,
  TransactionNotFoundError,
} from "@/application/ports/transaction-repository";
import {
  useDetailAccounts,
  useTransactionActions,
} from "@/infrastructure/hooks";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { DetailShell, TransactionDetailView } from "./detail-content";
import { DetailLoading } from "./detail-loading";
import { DetailNotFound } from "./detail-not-found";
import { buildDetailView } from "./detail-view-model";
import {
  describeReverseFailure,
  type ReverseFailureView,
} from "./reverse-error";

interface TransactionDetailScreenProps {
  transactionId: string;
  occurredAt?: string;
}

export const TransactionDetailScreen = ({
  transactionId,
  occurredAt,
}: TransactionDetailScreenProps) => {
  const { findTransaction, reverseTransaction } = useTransactionActions();
  const transactionQuery = useQuery({
    ...findTransaction({ id: transactionId, occurredAt }),
    retry: (failureCount, error) =>
      !(error instanceof TransactionNotFoundError) && failureCount < 3,
  });
  const accountsQuery = useDetailAccounts();
  const [reverseFailure, setReverseFailure] = useState<ReverseFailureView>();
  const reverseMutation = useMutation({
    ...reverseTransaction(),
    onError: (error) => {
      setReverseFailure(describeReverseFailure(error));
      if (error instanceof TransactionAlreadyReversedError) {
        void transactionQuery.refetch();
      }
    },
  });

  const transaction = transactionQuery.data;
  const accounts = accountsQuery.data?.items ?? [];

  if (transactionQuery.isPending) {
    return (
      <DetailShell>
        <DetailLoading />
      </DetailShell>
    );
  }

  if (transactionQuery.isError || !transaction) {
    return (
      <DetailShell>
        <DetailNotFound />
      </DetailShell>
    );
  }

  if (accountsQuery.isPending) {
    return (
      <DetailShell>
        <DetailLoading />
      </DetailShell>
    );
  }

  const view = buildDetailView(transaction, accounts);
  const displayView =
    reverseFailure?.terminal && view.reverseAction.kind === "enabled"
      ? {
          ...view,
          reverseAction: {
            kind: "disabled" as const,
            label: reverseFailure.actionLabel ?? "Can't be reversed",
          },
        }
      : view;
  const handleReverse = () => {
    setReverseFailure(undefined);
    reverseMutation.mutate({
      id: transaction.id,
      originalOccurredAt: transaction.occurredAt.toISOString(),
      occurredAt: new Date().toISOString(),
    });
  };

  return (
    <DetailShell>
      <TransactionDetailView
        view={displayView}
        onReverse={handleReverse}
        isReversing={reverseMutation.isPending}
        reverseStatus={reverseFailure?.message}
      />
    </DetailShell>
  );
};
