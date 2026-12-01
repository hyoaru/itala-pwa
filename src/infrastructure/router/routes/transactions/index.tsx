import { AsyncBoundary } from "@/infrastructure/components/ui/async-boundary";
import { useTransactionActions } from "@/infrastructure/hooks";
import { useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { TransactionTile } from "@/infrastructure/components/transaction-tile";

export const Route = createFileRoute("/transactions/")({
  beforeLoad: ({ context }) => {
    if (!context.authenticationSession.isAuthenticated) {
      throw redirect({ to: "/sign-in" });
    }
  },
  component: RouteComponent,
});

type Filter = "all" | "out" | "in" | "tr";

// eslint-disable-next-line react-refresh/only-export-components
function RouteComponent() {
  const [filter, setFilter] = useState<Filter>("all");
  return (
    <div className="mx-auto flex h-full w-full max-w-2xl flex-col gap-y-3">
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-2xl font-semibold">Activity</h1>
      </div>
      <div className="flex gap-1.5">
        {(
          [
            ["all", "All"],
            ["out", "Money out"],
            ["in", "Money in"],
            ["tr", "Transfers"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={
              filter === key
                ? "bg-accent text-accent-foreground rounded-[6px] px-3 py-1.5 text-xs font-semibold"
                : "bg-default text-muted rounded-[6px] px-3 py-1.5 text-xs"
            }
          >
            {label}
          </button>
        ))}
      </div>
      <div className="flex-1">
        <AsyncBoundary>
          <ActivityList filter={filter} />
        </AsyncBoundary>
      </div>
      <p className="text-muted text-xs">
        Newest first. No category column — Groceries is an account.
      </p>
    </div>
  );
}

function ActivityList(props: { filter: Filter }) {
  const { findTransactionsInfinite } = useTransactionActions();
  const { data } = useSuspenseInfiniteQuery(findTransactionsInfinite());
  const all = data.pages.flatMap((page) => page.items);
  // Simple filter by type: out = expense, in = income, tr = transfer (not in mock, so split demo would be tr)
  // For mock, we have only expense/income, so tr shows empty or split demo if present
  const filtered = all.filter((t) => {
    if (props.filter === "all") return true;
    if (props.filter === "out") return t.type === "expense";
    if (props.filter === "in") return t.type === "income";
    if (props.filter === "tr") return false; // mock has no transfer; would be split
    return true;
  });
  if (filtered.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-8">
        <p className="text-muted text-sm">No activity yet</p>
        <p className="text-muted text-center text-xs">
          Your transactions will appear here.
        </p>
      </div>
    );
  }
  return (
    <div className="space-y-2">
      {filtered.map((t) => (
        <TransactionTile
          key={t.id}
          transaction={t}
          onEdit={() => {}}
          onDelete={() => {}}
        />
      ))}
    </div>
  );
}
