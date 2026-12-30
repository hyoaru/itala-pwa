import { AsyncBoundary } from "@/infrastructure/components/ui/async-boundary";
import { useTransactionActions } from "@/infrastructure/hooks";
import { Button } from "@heroui/react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/transactions/$transactionId")({
  beforeLoad: ({ context }) => {
    if (!context.authenticationSession.isAuthenticated) {
      throw redirect({ to: "/sign-in" });
    }
  },
  component: RouteComponent,
});

// eslint-disable-next-line react-refresh/only-export-components
function RouteComponent() {
  const { transactionId } = Route.useParams();
  const { findTransaction } = useTransactionActions();
  const { data: transaction } = useQuery(
    findTransaction({ id: transactionId }),
  );
  const [reversed, setReversed] = useState(false);

  if (!transaction) {
    return (
      <div className="mx-auto flex h-full w-full max-w-2xl flex-col gap-y-4">
        <p className="text-muted">Not found.</p>
      </div>
    );
  }

  const formattedDate = new Date(transaction.occurredAt).toLocaleDateString(
    "en-US",
    {
      month: "short",
      day: "numeric",
      year: "numeric",
    },
  );
  const amount = Number(transaction.amount).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const isIncome = transaction.type === "income";

  // For mock single-leg, infer counterparty for display: Weekly groceries -> Cash/Groceries demo
  const rows =
    transaction.description === "Weekly groceries"
      ? [
          { name: "Cash", amount: "-₱1,250.00" },
          { name: "Groceries", amount: "+₱1,250.00" },
        ]
      : transaction.description === "Payday"
        ? [
            { name: "Salary", amount: "-₱8,000.00" },
            { name: "Cash", amount: "+₱8,000.00" },
          ]
        : [{ name: "Cash", amount: `${isIncome ? "+" : "-"}₱${amount}` }];

  return (
    <div className="mx-auto flex h-full w-full max-w-2xl flex-col gap-y-4">
      <Link
        to="/transactions"
        className="it-btn it-btn--quiet w-11 shrink-0 px-0"
      >
        <ArrowLeft className="" />
      </Link>
      <div>
        <h1 className="page-title">{transaction.description}</h1>
        <p className="text-muted flex items-center gap-1.5 text-sm">
          {formattedDate} ·{" "}
          <span className="badge text-muted">
            {isIncome ? "Income" : "Expense"}
          </span>
          {reversed && <span className="badge text-muted">Reversed</span>}
        </p>
      </div>
      <div className="space-y-2">
        {rows.map((row) => (
          <div
            key={row.name}
            className="border-line rounded-control flex items-center justify-between border px-4 py-3"
          >
            <span className="text-sm">{row.name}</span>
            <span className="amount">{row.amount}</span>
          </div>
        ))}
      </div>
      <p className="text-muted text-xs">
        {reversed
          ? "Reversed · kept as audit, removed from lists."
          : "Money out of Cash."}
      </p>
      <AsyncBoundary>
        <Button
          variant="primary"
          className="w-full font-semibold"
          isDisabled={reversed}
          onPress={() => setReversed(true)}
        >
          {reversed ? "Already reversed (409)" : "Reverse transaction"}
        </Button>
      </AsyncBoundary>
      <p className="text-muted text-xs">
        Reverse adds the money back the other way and removes the list rows. No
        edit, no delete.
      </p>
    </div>
  );
}
