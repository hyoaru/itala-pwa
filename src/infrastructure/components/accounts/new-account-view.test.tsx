import { readFileSync } from "node:fs";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { NewAccountView } from "./new-account-view";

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

const renderNew = (
  overrides: Partial<Parameters<typeof NewAccountView>[0]> = {},
) =>
  renderToStaticMarkup(
    <NewAccountView
      name=""
      type="asset"
      icon={null}
      onNameChange={noop}
      onTypeChange={noop}
      onIconChange={noop}
      onSubmit={noop}
      {...overrides}
    />,
  );

describe("new account view", () => {
  it("renders guide 07's eyebrow, title, back link, fields, type tiles and one lime save", () => {
    const html = renderNew();

    expect(html).toContain(">Add a place for your money</p>");
    expect(html).toContain("screen-head form-heading");
    expect(html).toContain(">New account</h1>");
    expect(html).toContain('aria-label="Back to accounts"');
    expect(html).toContain('href="/transactions"');
    expect(html.indexOf("Add a place for your money")).toBeLessThan(
      html.indexOf(">New account</h1>"),
    );
    expect(html).not.toContain(">Accounts<");

    expect(html).toContain('for="account-name">Name</label>');
    expect(html).toContain('id="account-name"');
    expect(html).toContain('placeholder="e.g. Cash"');

    expect(html).toContain(">Asset</span>");
    expect(html).toContain(">Cash, bank, wallet</span>");
    expect(html).toContain(">Liability</span>");
    expect(html).toContain(">A card or loan you owe</span>");
    expect(html).toContain(">Income</span>");
    expect(html).toContain(">Salary, allowance</span>");
    expect(html).toContain(">Expense</span>");
    expect(html).toContain(">Groceries, transport</span>");
    expect(html).toContain("Type sets how this account shows up in Browse.");
    expect(html).toContain('Icon <span class="it-optional">Optional</span>');
    expect(html).toContain("Optional. Uses the type default if you pick none.");

    expect((html.match(/class="it-btn it-btn--lime"/g) ?? []).length).toBe(1);
    expect(html).toContain(">Save account</button>");
  });

  it("presses the selected type tile and renders the 5x2 AccountIcon picker", () => {
    const html = renderNew({ type: "expense", icon: "bank" });

    expect(html).toMatch(
      /aria-pressed="true"[^>]*><span class="type-option__name">Expense/,
    );
    expect(html).toMatch(
      /aria-pressed="false"[^>]*><span class="type-option__name">Asset/,
    );
    expect(html).toContain('class="it-icon-picker"');
    expect((html.match(/class="it-icon-option"/g) ?? []).length).toBe(10);
    expect((html.match(/class="it-account-icon"/g) ?? []).length).toBe(10);
    expect(html).toContain('aria-pressed="true" aria-label="Bank"');
    expect(html).toContain('aria-label="Wallet"');
    expect(html).toContain('aria-label="Tag"');
  });

  it("shows plain-words field and duplicate-name errors and a busy save", () => {
    const html = renderNew({
      name: "",
      nameError: "Add a name for this account.",
      formError: "An account with this name already exists.",
      pending: true,
    });

    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain("Add a name for this account.");
    expect(html).toContain('role="alert"');
    expect(html).toContain("An account with this name already exists.");
    expect(html).toContain(">Saving...</button>");
    expect(html).toContain('disabled=""');
  });
});

describe("account screen styles", () => {
  it("uses tokens, 44px targets, the 5-column picker, and a surfaced ink selection border", () => {
    const css = readFileSync(
      new URL("../../styles/account.css", import.meta.url),
      "utf8",
    );

    expect(css).toContain("max-width: var(--phone-width)");
    expect(css).toContain("background: var(--background)");
    expect(css).toContain("grid-template-columns: repeat(5, minmax(0, 1fr))");
    expect(css).toContain("height: var(--tap-min)");
    expect(css).toContain("border-color: var(--ink)");
    expect(css).toContain("background: var(--surface)");
    expect(css).toContain("border-radius: var(--r-control)");
    expect(css).toContain("border-radius: var(--r-card)");
    expect(css).toContain("font-variant-numeric: lining-nums tabular-nums");
    expect(css).toContain("outline: 2px solid var(--focus)");
    expect(css).toContain("outline-offset: 2px");
    expect(css).not.toContain("box-shadow:");
    expect(css).not.toContain("border-radius: 999");
  });
});
