import { SESSION_ENDED_NOTICE } from "@/infrastructure/components/auth-copy";
import {
  rememberSignInNotice,
  rememberSignInReturnPath,
} from "@/infrastructure/stores/auth-flow";
import { safeInternalPath } from "./return-path";

export const browserAppLocation = (): string | null => {
  if (typeof window === "undefined") return null;
  return `${window.location.pathname}${window.location.search}${window.location.hash}`;
};

export const rememberSessionEnded = (currentLocation?: string | null): void => {
  rememberSignInNotice(SESSION_ENDED_NOTICE);
  const returnPath = safeInternalPath(currentLocation);
  if (returnPath) rememberSignInReturnPath(returnPath);
};
