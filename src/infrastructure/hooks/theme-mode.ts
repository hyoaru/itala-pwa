import type { User } from "@/domain/entities";
import { useAuthenticationSessionContext } from "@/infrastructure/contexts/authentication-session";
import { useCallback, useEffect, useState } from "react";

export const THEME_MODE_IDS = ["default", "jiya"] as const;
export type ThemeMode = (typeof THEME_MODE_IDS)[number];
export const DEFAULT_THEME_MODE: ThemeMode = "default";

const THEME_MODE_STORAGE_PREFIX = "itala:theme-mode:";

type PreferenceStorage = Pick<Storage, "getItem" | "setItem">;

export const personKeyFor = (user: User | null): string | null => {
  if (!user) return null;
  const email = user.email.trim().toLowerCase();
  return email || user.id || null;
};

export const themeModeStorageKey = (personKey: string): string =>
  `${THEME_MODE_STORAGE_PREFIX}${personKey}`;

const isThemeMode = (value: string | null): value is ThemeMode =>
  value === "default" || value === "jiya";

export const readThemeMode = (
  personKey: string,
  storage: PreferenceStorage = localStorage,
): ThemeMode => {
  try {
    const stored = storage.getItem(themeModeStorageKey(personKey));
    return isThemeMode(stored) ? stored : DEFAULT_THEME_MODE;
  } catch {
    return DEFAULT_THEME_MODE;
  }
};

export const writeThemeMode = (
  personKey: string,
  mode: ThemeMode,
  storage: PreferenceStorage = localStorage,
): void => {
  try {
    storage.setItem(themeModeStorageKey(personKey), mode);
  } catch {}
};

export const applyThemeMode = (
  mode: ThemeMode | null,
  root: HTMLElement = document.documentElement,
): void => {
  if (mode === null) {
    delete root.dataset.mode;
    return;
  }
  root.dataset.mode = mode;
};

export function useThemeMode() {
  const { user } = useAuthenticationSessionContext();
  const personKey = personKeyFor(user);
  const [mode, setModeState] = useState<ThemeMode>(() =>
    personKey ? readThemeMode(personKey) : DEFAULT_THEME_MODE,
  );

  useEffect(() => {
    if (!personKey) {
      setModeState(DEFAULT_THEME_MODE);
      applyThemeMode(null);
      return;
    }
    const stored = readThemeMode(personKey);
    setModeState(stored);
    applyThemeMode(stored);
  }, [personKey]);

  const setMode = useCallback(
    (nextMode: ThemeMode) => {
      if (!personKey) return;
      setModeState(nextMode);
      writeThemeMode(personKey, nextMode);
      applyThemeMode(nextMode);
    },
    [personKey],
  );

  return { mode, setMode };
}
