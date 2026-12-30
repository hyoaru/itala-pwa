import { TransactionDetailScreen } from "@/infrastructure/components";
import { createFileRoute, redirect } from "@tanstack/react-router";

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
  return (
    <TransactionDetailScreen
      key={transactionId}
      transactionId={transactionId}
    />
  );
}
