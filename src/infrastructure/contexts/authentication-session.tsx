import { AuthenticatedSession, User } from "@/domain/entities";
import {
  clearSessionTokens,
  establishSessionTokens,
  readSessionTokens,
} from "@/infrastructure/auth/session-tokens";
import {
  browserAppLocation,
  rememberSessionEnded,
} from "@/infrastructure/auth/session-recovery";
import { sessionEvents } from "@/infrastructure/events/session";
import { useQueryClient } from "@tanstack/react-query";
import { jwtDecode } from "jwt-decode";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

export type AuthenticationSessionState = {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setSession: (session: AuthenticatedSession) => void;
  clearSession: () => void;
};

// eslint-disable-next-line react-refresh/only-export-components
export const AuthenticationSessionContext = createContext<
  AuthenticationSessionState | undefined
>(undefined);

export function AuthenticationSessionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const queryClient = useQueryClient();

  const clearSession = useCallback(() => {
    clearSessionTokens();
    setUser(null);
    void queryClient.cancelQueries();
    queryClient.clear();
  }, [queryClient]);

  const createUserFromIdToken = (idToken: string): User => {
    const idClaims = jwtDecode<{
      sub: string;
      email: string;
      "custom:first_name": string;
      "custom:last_name": string;
    }>(idToken);

    return new User({
      id: idClaims.sub,
      email: idClaims.email,
      firstName: idClaims["custom:first_name"],
      lastName: idClaims["custom:last_name"],
    });
  };

  const setSession = (newSession: AuthenticatedSession) => {
    establishSessionTokens(newSession);
    setUser(createUserFromIdToken(newSession.idToken));
  };

  useEffect(() => {
    const { accessToken, idToken, refreshToken } = readSessionTokens();

    if (!accessToken || !idToken || !refreshToken) {
      setIsLoading(false);
      return;
    }

    try {
      setUser(createUserFromIdToken(idToken));
    } catch {
      clearSession();
    } finally {
      setIsLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    const off1 = sessionEvents.on("refreshed", (session) => {
      if (session) {
        setUser(createUserFromIdToken(session.idToken));
      }
    });
    const off2 = sessionEvents.on("expired", () => {
      rememberSessionEnded(browserAppLocation());
      clearSession();
    });
    return () => {
      off1();
      off2();
    };
  }, [clearSession]);

  const isAuthenticated = user !== null;

  return (
    <AuthenticationSessionContext.Provider
      value={{
        user,
        isAuthenticated,
        isLoading,
        setSession,
        clearSession,
      }}
    >
      {children}
    </AuthenticationSessionContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuthenticationSessionContext() {
  const context = useContext(AuthenticationSessionContext);
  if (!context) {
    throw new Error(
      "useAuthenticationSessionContext must be used within a AuthenticationSessionProvider",
    );
  }
  return context;
}
