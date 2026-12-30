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
  const [reverseStatus, setReverseStatus] = useState<string>();
  const reverseMutation = useMutation({
    ...reverseTransaction(),
    onError: (error) => {
      if (error instanceof TransactionAlreadyReversedError) {
        setReverseStatus("Already reversed");
        void transactionQuery.refetch();
        return;
      }
      setReverseStatus("Couldn't reverse this transaction. Try again.");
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
  const handleReverse = () => {
    setReverseStatus(undefined);
    reverseMutation.mutate({
      id: transaction.id,
      originalOccurredAt: transaction.occurredAt.toISOString(),
      occurredAt: new Date().toISOString(),
    });
  };

  return (
    <DetailShell>
      <TransactionDetailView
        view={view}
        onReverse={handleReverse}
        isReversing={reverseMutation.isPending}
        reverseStatus={reverseStatus}
      />
    </DetailShell>
  );
};
