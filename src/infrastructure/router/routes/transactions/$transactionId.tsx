import { TransactionDetailScreen } from "@/infrastructure/components";
import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/transactions/$transactionId")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { occurred_at?: string } => ({
    occurred_at:
      typeof search.occurred_at === "string" &&
      search.occurred_at.trim().length > 0
        ? search.occurred_at
        : undefined,
  }),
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
  const { occurred_at } = Route.useSearch();
  return (
    <TransactionDetailScreen
      key={`${transactionId}-${occurred_at ?? ""}`}
      transactionId={transactionId}
      occurredAt={occurred_at}
    />
  );
}
