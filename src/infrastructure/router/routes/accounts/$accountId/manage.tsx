import { ManageAccountScreen } from "@/infrastructure/components";
import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/accounts/$accountId/manage")({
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
  return <ManageAccountScreen key={accountId} accountId={accountId} />;
}
