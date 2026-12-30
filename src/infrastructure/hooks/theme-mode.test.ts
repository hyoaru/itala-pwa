import { User } from "@/domain/entities";
import { describe, expect, it } from "vitest";
import {
  applyThemeMode,
  DEFAULT_THEME_MODE,
  personKeyFor,
  readThemeMode,
  themeModeStorageKey,
  writeThemeMode,
} from "./theme-mode";

const fakeStorage = () => {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
  };
};

const user = (id: string, email: string) =>
  new User({ id, email, firstName: "Jiya", lastName: "Santos" });

describe("theme mode preference", () => {
  it("is off by default for a person who has not chosen a mode", () => {
    const storage = fakeStorage();
    expect(readThemeMode("jiya@example.com", storage)).toBe(DEFAULT_THEME_MODE);
    expect(readThemeMode("jiya@example.com", storage)).toBe("default");
  });

  it("persists per person so another person does not inherit Jiya mode", () => {
    const storage = fakeStorage();

    writeThemeMode("jiya@example.com", "jiya", storage);

    expect(readThemeMode("jiya@example.com", storage)).toBe("jiya");
    expect(readThemeMode("ana@example.com", storage)).toBe("default");
    expect(storage.getItem(themeModeStorageKey("jiya@example.com"))).toBe(
      "jiya",
    );
  });

  it("restores Default when the person chooses Default again", () => {
    const storage = fakeStorage();

    writeThemeMode("jiya@example.com", "jiya", storage);
    writeThemeMode("jiya@example.com", "default", storage);

    expect(readThemeMode("jiya@example.com", storage)).toBe("default");
  });

  it("keys the signed-in person by their normalized email", () => {
    expect(personKeyFor(user("sub-1", "  Jiya@Example.com "))).toBe(
      "jiya@example.com",
    );
    expect(personKeyFor(null)).toBeNull();
  });

  it("applies data-mode jiya and Default, and clears it when signed out", () => {
    const root = { dataset: {} } as unknown as HTMLElement;

    applyThemeMode("jiya", root);
    expect(root.dataset.mode).toBe("jiya");

    applyThemeMode("default", root);
    expect(root.dataset.mode).toBe("default");

    applyThemeMode(null, root);
    expect(root.dataset.mode).toBeUndefined();
  });
});
