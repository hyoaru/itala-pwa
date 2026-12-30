import { NewAccountScreen } from "@/infrastructure/components";
import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/accounts/new")({
  beforeLoad: ({ context }) => {
    if (!context.authenticationSession.isAuthenticated) {
      throw redirect({ to: "/sign-in" });
    }
  },
  component: RouteComponent,
});

// eslint-disable-next-line react-refresh/only-export-components
function RouteComponent() {
  return <NewAccountScreen />;
}
