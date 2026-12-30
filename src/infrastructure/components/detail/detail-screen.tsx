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
import {
  DetailHeader,
  DetailShell,
  TransactionDetailView,
} from "./detail-content";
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

  if (transactionQuery.isPending || accountsQuery.isPending) {
    return (
      <DetailShell>
        <DetailHeader />
      </DetailShell>
    );
  }

  if (!transaction) {
    return (
      <DetailShell>
        <DetailHeader />
        <p className="detail-state">Not found.</p>
      </DetailShell>
    );
  }

  const view = buildDetailView(transaction, accounts);
  const handleReverse = () => {
    setReverseStatus(undefined);
    reverseMutation.mutate({
      id: transaction.id,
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
