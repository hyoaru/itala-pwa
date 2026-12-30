import { BrowseScreen } from "@/infrastructure/components";
import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/transactions/")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { recorded?: string; view?: "accounts" } => ({
    recorded:
      typeof search.recorded === "string" && search.recorded.trim().length > 0
        ? search.recorded
        : undefined,
    view: search.view === "accounts" ? "accounts" : undefined,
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
  const { recorded, view } = Route.useSearch();
  return (
    <BrowseScreen
      recordedMessage={recorded}
      initialTab={view === "accounts" ? "accounts" : undefined}
    />
  );
}
