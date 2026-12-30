export interface PerformSignOutDependencies {
  readRefreshToken: () => string | null;
  clearSession: () => void;
  navigateToSignIn: () => void;
  revokeSession: (refreshToken: string) => Promise<void>;
}

export const performSignOut = ({
  readRefreshToken,
  clearSession,
  navigateToSignIn,
  revokeSession,
}: PerformSignOutDependencies): void => {
  const refreshToken = readRefreshToken();
  clearSession();
  navigateToSignIn();
  if (refreshToken) {
    try {
      void revokeSession(refreshToken).catch(() => undefined);
    } catch {}
  }
};
