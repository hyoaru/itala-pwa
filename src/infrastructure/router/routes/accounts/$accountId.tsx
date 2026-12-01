import { AsyncBoundary } from "@/infrastructure/components/ui/async-boundary";
import { TransactionTile } from "@/infrastructure/components/transaction-tile";
import {
  useAccountActions,
  useTransactionActions,
} from "@/infrastructure/hooks";
import {
  useSuspenseInfiniteQuery,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/accounts/$accountId")({
  beforeLoad: ({ context }) => {
    if (!context.authenticationSession.isAuthenticated) {
      throw redirect({ to: "/sign-in" });
    }
  },
  component: RouteComponent,
});

// eslint-disable-next-line react-refresh/only-export-components
function RouteComponent() {
  const { accountId } = Route.useParams();
  const { findAccount } = useAccountActions();
  const { findTransactionsInfinite } = useTransactionActions();
  const { data: account } = useSuspenseQuery(findAccount({ id: accountId }));
  const { data } = useSuspenseInfiniteQuery(
    findTransactionsInfinite({ accountId }),
  );
  const transactions = data.pages.flatMap((page) => page.items);
  const getType = (name: string) => {
    const lower = name.toLowerCase();
    if (lower === "cash") return "asset";
    if (lower === "salary") return "income";
    if (lower === "groceries" || lower === "transport") return "expense";
    return "asset";
  };
  const type = getType(account.name);
  const balance = Number(account.balance).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return (
    <div className="mx-auto flex h-full w-full max-w-2xl flex-col gap-y-4">
      <Link
        to="/accounts"
        className="button button--icon button--secondary w-max"
      >
        <ArrowLeft className="" />
      </Link>
      <div>
        <h1 className="font-heading text-2xl font-semibold">
          {account.name}{" "}
          <span className="text-muted text-sm font-normal">· {type}</span>
        </h1>
        <p className="font-heading text-3xl font-semibold">₱{balance}</p>
      </div>
      <div className="flex-1">
        <AsyncBoundary>
          {transactions.length === 0 ? (
            <p className="text-muted py-8 text-center text-sm">
              No transactions yet.
            </p>
          ) : (
            <div className="space-y-2">
              {transactions.map((t) => (
                <TransactionTile
                  key={t.id}
                  transaction={t}
                  onEdit={() => {}}
                  onDelete={() => {}}
                />
              ))}
            </div>
          )}
        </AsyncBoundary>
      </div>
    </div>
  );
}
