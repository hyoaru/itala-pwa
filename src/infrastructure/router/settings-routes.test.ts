/// <reference types="node" />
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (relativePath: string) =>
  readFileSync(new URL(relativePath, import.meta.url), "utf8");

describe("settings route", () => {
  it("registers /settings in the generated route tree", () => {
    const routeTree = read("./routeTree.gen.ts");

    expect(routeTree).toMatch(/id:\s*["']\/settings["']/);
    expect(routeTree).toMatch(/path:\s*["']\/settings["']/);
  });

  it("guards /settings with the sign-in redirect and wires profile, mode and sign out", () => {
    const settingsRoute = read("./routes/settings.tsx");

    expect(settingsRoute).toContain('createFileRoute("/settings")');
    expect(settingsRoute).toContain('throw redirect({ to: "/sign-in" })');
    expect(settingsRoute).toContain("<SettingsScreen");
    expect(settingsRoute).toContain("buildSettingsProfile(user)");
    expect(settingsRoute).toContain("useThemeMode");
    expect(settingsRoute).toContain("performSignOut");
    expect(settingsRoute).toContain(
      'navigate({ to: "/sign-in", replace: true })',
    );
  });

  it("adds the Home Settings gear entry to the guarded /settings route", () => {
    const homeHeader = read("../components/home/home-header.tsx");
    const homeScreen = read("../components/home/home-screen.tsx");

    expect(homeHeader).toContain('to="/settings"');
    expect(homeHeader).toContain('className="icon-button home-settings"');
    expect(homeHeader).toContain('aria-label="Settings"');
    expect(homeHeader).toContain("brand-row brand-row--home");
    expect(homeHeader).toContain("home-actions");
    expect(homeScreen).not.toContain("/settings");
  });

  it("returns to Home from the Settings back link", () => {
    const screen = read("../components/settings/settings-screen.tsx");

    expect(screen).toContain('to="/dashboard"');
    expect(screen).toContain("aria-label={SETTINGS_COPY.backLabel}");
  });
});
