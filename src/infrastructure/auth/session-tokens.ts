import type { AuthenticatedSession } from "@/domain/entities";

const ACCESS_TOKEN_KEY = "ACCESS_TOKEN";
const ID_TOKEN_KEY = "ID_TOKEN";
const REFRESH_TOKEN_KEY = "REFRESH_TOKEN";

export type TokenStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

let sessionEpoch = 0;

export const getSessionEpoch = (): number => sessionEpoch;

export const readAccessToken = (
  storage: TokenStorage = localStorage,
): string | null => storage.getItem(ACCESS_TOKEN_KEY);

export const readRefreshToken = (
  storage: TokenStorage = localStorage,
): string | null => storage.getItem(REFRESH_TOKEN_KEY);

export const readSessionTokens = (storage: TokenStorage = localStorage) => ({
  accessToken: storage.getItem(ACCESS_TOKEN_KEY),
  idToken: storage.getItem(ID_TOKEN_KEY),
  refreshToken: storage.getItem(REFRESH_TOKEN_KEY),
});

export const writeSessionTokens = (
  session: AuthenticatedSession,
  storage: TokenStorage = localStorage,
): void => {
  storage.setItem(ACCESS_TOKEN_KEY, session.accessToken);
  storage.setItem(ID_TOKEN_KEY, session.idToken);
  storage.setItem(REFRESH_TOKEN_KEY, session.refreshToken);
};

export const establishSessionTokens = (
  session: AuthenticatedSession,
  storage: TokenStorage = localStorage,
): void => {
  sessionEpoch += 1;
  writeSessionTokens(session, storage);
};

export const clearSessionTokens = (
  storage: TokenStorage = localStorage,
): void => {
  storage.removeItem(ACCESS_TOKEN_KEY);
  storage.removeItem(ID_TOKEN_KEY);
  storage.removeItem(REFRESH_TOKEN_KEY);
  sessionEpoch += 1;
};
