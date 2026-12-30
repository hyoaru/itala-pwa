import type { AuthenticatedSession } from "@/domain/entities";
import {
  clearSessionTokens,
  getSessionEpoch,
  readAccessToken,
  readRefreshToken,
  writeSessionTokens,
  type TokenStorage,
} from "./session-tokens";

export interface RefreshQueueDependencies {
  refresh: (refreshToken: string) => Promise<AuthenticatedSession>;
  onRefreshed: (session: AuthenticatedSession) => void;
  onExpired: () => void;
  storage?: TokenStorage;
}

// Single-flight token refresh that is abandoned when the session changes or
// signs out while a refresh request is still in flight.
export class RefreshQueue {
  private dependencies: RefreshQueueDependencies;
  private isRefreshing = false;
  private refreshPromise: Promise<boolean> | null = null;

  public constructor(dependencies: RefreshQueueDependencies) {
    this.dependencies = dependencies;
  }

  private storage(): TokenStorage {
    return this.dependencies.storage ?? localStorage;
  }

  public async refreshForRequest(requestEpoch: number): Promise<boolean> {
    if (requestEpoch !== getSessionEpoch()) return false;
    const refreshToken = readRefreshToken(this.storage());
    if (!refreshToken) return false;

    if (!this.isRefreshing || !this.refreshPromise) {
      this.isRefreshing = true;
      this.refreshPromise = this.dependencies
        .refresh(refreshToken)
        .then((session) => {
          if (getSessionEpoch() !== requestEpoch) return false;
          writeSessionTokens(session, this.storage());
          this.dependencies.onRefreshed(session);
          return true;
        })
        .catch(() => {
          if (getSessionEpoch() === requestEpoch) {
            clearSessionTokens(this.storage());
            this.dependencies.onExpired();
          }
          return false;
        })
        .finally(() => {
          this.isRefreshing = false;
          this.refreshPromise = null;
        });
    }

    const refreshed = await this.refreshPromise;
    if (!refreshed) return false;
    if (getSessionEpoch() !== requestEpoch) return false;
    return readAccessToken(this.storage()) !== null;
  }
}
