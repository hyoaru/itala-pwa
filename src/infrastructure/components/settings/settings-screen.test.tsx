/// <reference types="node" />
import { readFileSync } from "node:fs";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SettingsScreen } from "./settings-screen";

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    to,
    children,
    ...rest
  }: {
    to: string;
    children?: ReactNode;
    [key: string]: unknown;
  }) => (
    <a href={to} {...rest}>
      {children}
    </a>
  ),
}));

const noop = () => undefined;

const renderSettings = (
  overrides: Partial<Parameters<typeof SettingsScreen>[0]> = {},
) =>
  renderToStaticMarkup(
    <SettingsScreen
      profile={{ initial: "J", name: "Jiya", email: "jiya@example.com" }}
      mode="default"
      onModeChange={noop}
      onSignOut={noop}
      {...overrides}
    />,
  );

describe("settings screen markup", () => {
  it("renders guide 16's eyebrow, heading, back link, profile and quiet sign out", () => {
    const html = renderSettings();

    expect(html).toContain("settings-screen");
    expect(html).toContain("settings-pad");
    expect(html).toContain(">Your space</p>");
    expect(html).toContain("screen-head form-heading");
    expect(html).toContain(
      '<h1 id="settings-title" class="page-title">Settings</h1>',
    );
    expect(html).toContain('href="/dashboard"');
    expect(html).toContain('class="icon-button"');
    expect(html).toContain('aria-label="Back to home"');

    expect(html).toContain('class="settings-profile"');
    expect(html).toContain('aria-label="Profile"');
    expect(html).toContain(
      'class="settings-avatar" aria-hidden="true">J</span>',
    );
    expect(html).toContain('class="settings-name">Jiya</p>');
    expect(html).toContain('class="settings-email">jiya@example.com</p>');

    expect(html).toContain('class="settings-panel"');
    expect(html).toContain('aria-label="Personal mode"');
    expect(html).toContain(">Jiya mode</p>");
    expect(html).toContain("Pink accent and Baloo 2 titles for your space.");

    expect(html).toContain('role="group"');
    expect(html).toContain('aria-label="Jiya mode"');
    expect(html).toContain(
      'class="it-btn it-btn--quiet signout-button" type="button"',
    );
    expect(html).toContain(">Sign out</button>");
    expect(html).not.toContain("idToken");
    expect(html).not.toContain("accessToken");
  });

  it("shows Default selected and Jiya off by default", () => {
    const html = renderSettings({ mode: "default" });

    expect(html).toContain(
      '<button type="button" class="selected" aria-pressed="true">Default</button>',
    );
    expect(html).toContain(
      '<button type="button" aria-pressed="false">Jiya</button>',
    );
    expect((html.match(/aria-pressed="true"/g) ?? []).length).toBe(1);
    expect((html.match(/class="selected"/g) ?? []).length).toBe(1);
  });

  it("shows Jiya selected when the preference is on", () => {
    const html = renderSettings({ mode: "jiya" });

    expect(html).toContain(
      '<button type="button" aria-pressed="false">Default</button>',
    );
    expect(html).toContain(
      '<button type="button" class="selected" aria-pressed="true">Jiya</button>',
    );
  });

  it("disables Sign out and shows pending copy while signing out", () => {
    const html = renderSettings({ signingOut: true });

    expect(html).toContain('aria-busy="true"');
    expect(html).toMatch(/<button[^>]*disabled=""/);
    expect(html).toContain(">Signing out...</button>");
  });
});

describe("settings styles", () => {
  it("uses tokens, 44px targets, visible focus and flat surfaces", () => {
    const css = readFileSync(
      new URL("../../styles/settings.css", import.meta.url),
      "utf8",
    );

    expect(css).toContain("max-width: var(--phone-width)");
    expect(css).toContain("background: var(--background)");
    expect(css).toContain("min-height: var(--tap-min)");
    expect(css).toContain("border-radius: var(--r-card)");
    expect(css).toContain("border-radius: var(--r-control)");
    expect(css).toContain("background: var(--accent)");
    expect(css).toContain("color: var(--on-accent)");
    expect(css).toContain("outline: 2px solid var(--focus)");
    expect(css).toContain("outline-offset: 2px");
    expect(css).not.toContain("box-shadow:");
    expect(css).not.toContain("gradient");
  });
});
