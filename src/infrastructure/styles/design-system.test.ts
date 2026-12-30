/// <reference types="node" />
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const tokensCss = readFileSync(
  new URL("./tokens.css", import.meta.url),
  "utf8",
);
const componentsCss = readFileSync(
  new URL("./components.css", import.meta.url),
  "utf8",
);

const normalizeCss = (css: string) =>
  css.replace(/\s+/g, " ").replace(/\(\s+/g, "(").replace(/\s+\)/g, ")");

const expectTokens = (block: string, values: Record<string, string>) => {
  const normalized = normalizeCss(block);
  for (const [name, value] of Object.entries(values)) {
    expect(normalized).toContain(`--${name}: ${normalizeCss(value)};`);
  }
};

describe("Itala design system styles", () => {
  it("keeps the light and dark colour tokens exact", () => {
    const light = tokensCss.slice(
      tokensCss.indexOf('[data-theme="light"]'),
      tokensCss.indexOf('[data-theme="dark"]'),
    );
    expectTokens(light, {
      background: "#ffffff",
      surface: "#f5f5f6",
      ink: "#11181c",
      "on-ink": "#ffffff",
      hero: "#211d19",
      "on-hero": "#f4efe6",
      "hero-muted": "#c9bdad",
      muted: "#6b6b73",
      accent: "#e1f138",
      "accent-jiya": "#ff62fc",
      "on-accent": "#11181c",
      line: "#e2e8f0",
      "line-note": "#cbd5e1",
      divider: "#f5f5f6",
      "money-in": "#2f7a45",
      danger: "#ff383c",
      "danger-soft": "#fff0f0",
      "danger-ink": "#c4262b",
      focus: "#11181c",
      flat: "none",
    });

    const darkStart = tokensCss.indexOf('[data-theme="dark"]');
    const dark = tokensCss.slice(
      darkStart,
      tokensCss.indexOf(":root {", darkStart),
    );
    expectTokens(dark, {
      background: "#000000",
      surface: "#0d0d0e",
      ink: "#f5f5f6",
      "on-ink": "#000000",
      hero: "#171411",
      muted: "#9f9fa9",
      accent: "#a2af00",
      "on-accent": "#000000",
      line: "#28282c",
      "line-note": "#3f3f46",
      divider: "#1a1a1d",
      "money-in": "#6cc08a",
      danger: "#db3b3e",
      "danger-soft": "#2a1517",
      "danger-ink": "#ff8a8d",
      focus: "#f5f5f6",
    });
  });

  it("defines the radii, tap target, motion tokens, and Jiya mode", () => {
    expectTokens(tokensCss, {
      "r-small": "10px",
      "r-control": "14px",
      "r-card": "20px",
      "tap-min": "44px",
      "ease-out-strong": "cubic-bezier(0.23, 1, 0.32, 1)",
      "duration-confirm": "400ms",
      "duration-press": "120ms",
      "duration-reduced": "0ms",
    });
    expect(tokensCss).toContain('[data-mode="jiya"]');
    expect(tokensCss).toContain("--accent: var(--accent-jiya);");
    expect(tokensCss).toContain("font-family: var(--font-jiya);");
  });

  it("ships every shared component class from the design system bundle", () => {
    for (const className of [
      ".it-account-icon",
      ".it-icon-picker",
      ".it-btn",
      ".it-btn--lime",
      ".it-btn--hero",
      ".it-btn--quiet",
      ".it-btn--danger",
      ".it-card",
      ".it-card--hero",
      ".it-chip",
      ".it-confirmation",
      ".it-dock",
      ".it-field",
      ".it-row",
      ".it-slide",
    ]) {
      expect(componentsCss).toContain(className);
    }
  });
});
