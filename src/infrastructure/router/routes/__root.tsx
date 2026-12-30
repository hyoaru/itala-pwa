import { Footer, Loading } from "@/infrastructure/components";
import { isProtectedAppPath } from "@/infrastructure/auth/return-path";
import {
  useAuthenticationSessionContext,
  type AuthenticationSessionState,
} from "@/infrastructure/contexts/authentication-session";
import { Toast } from "@heroui/react";
import type { QueryClient } from "@tanstack/react-query";
import {
  Outlet,
  createRootRouteWithContext,
  useNavigate,
  useRouterState,
} from "@tanstack/react-router";
import { useEffect } from "react";

export const Route = createRootRouteWithContext<{
  queryClient: QueryClient;
  authenticationSession: AuthenticationSessionState;
}>()({
  component: Root,
  pendingComponent: Loading,
});

// eslint-disable-next-line react-refresh/only-export-components
function Root() {
  const authenticationSession = useAuthenticationSessionContext();
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const navigate = useNavigate();

  useEffect(() => {
    if (authenticationSession.isLoading) return;
    if (
      !authenticationSession.isAuthenticated &&
      isProtectedAppPath(pathname)
    ) {
      void navigate({ to: "/sign-in", replace: true });
    }
  }, [
    authenticationSession.isLoading,
    authenticationSession.isAuthenticated,
    pathname,
    navigate,
  ]);

  return (
    <>
      <div className="container mx-auto h-dvh p-4 md:max-w-6xl md:p-8">
        <div className="flex h-full flex-col items-start justify-start">
          <Outlet />
          <Footer />
        </div>
      </div>

      <Toast.Provider />
    </>
  );
}
