import { performSignOut } from "@/infrastructure/auth/sign-out";
import { readRefreshToken } from "@/infrastructure/auth/session-tokens";
import {
  buildSettingsProfile,
  SettingsScreen,
} from "@/infrastructure/components";
import { useAuthenticationSessionContext } from "@/infrastructure/contexts/authentication-session";
import { useThemeMode } from "@/infrastructure/hooks";
import { useIdentityActions } from "@/infrastructure/hooks/identity";
import { useMutation } from "@tanstack/react-query";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";

export const Route = createFileRoute("/settings")({
  beforeLoad: ({ context }) => {
    if (!context.authenticationSession.isAuthenticated) {
      throw redirect({ to: "/sign-in" });
    }
  },
  component: RouteComponent,
});

// eslint-disable-next-line react-refresh/only-export-components
function RouteComponent() {
  const { user, clearSession } = useAuthenticationSessionContext();
  const navigate = useNavigate();
  const { signOut } = useIdentityActions();
  const signOutMutation = useMutation(signOut());
  const { mode, setMode } = useThemeMode();

  const handleSignOut = () => {
    performSignOut({
      readRefreshToken: () => readRefreshToken(),
      clearSession,
      navigateToSignIn: () => navigate({ to: "/sign-in", replace: true }),
      revokeSession: (refreshToken) =>
        signOutMutation.mutateAsync({ refreshToken }),
    });
  };

  return (
    <SettingsScreen
      profile={buildSettingsProfile(user)}
      mode={mode}
      signingOut={signOutMutation.isPending}
      onModeChange={setMode}
      onSignOut={handleSignOut}
    />
  );
}
