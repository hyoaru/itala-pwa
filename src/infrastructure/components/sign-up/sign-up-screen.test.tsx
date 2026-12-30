/// <reference types="node" />
import { readFileSync } from "node:fs";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CREATE_ACCOUNT_COPY } from "../auth-copy";
import { SignUpScreen } from "./sign-up-screen";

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

const renderScreen = (
  props: Partial<Parameters<typeof SignUpScreen>[0]> = {},
) => renderToStaticMarkup(<SignUpScreen {...props} />);

describe("create account screen markup", () => {
  it("renders guide 01's quiet layout and copy", () => {
    const html = renderScreen();

    expect(html).toContain("sign-in-screen");
    expect(html).toContain("brand-row");
    expect(html).toContain(">Itala</span>");
    expect(html).toContain(">A clear beginning</p>");
    expect(html).toContain('class="login-title">Start with Itala.</h1>');
    expect(html).toContain("A few details, then a clear place for your money.");
    expect(html).toContain('class="login-form signup-form"');

    expect((html.match(/class="it-btn it-btn--lime"/g) ?? []).length).toBe(1);
    expect(html).toContain(">Create account</button>");
    expect(html).not.toContain("it-btn--quiet");
    expect(html).not.toContain("badge");
    expect(html).not.toContain("mock");
    expect(html).not.toContain("ledger");
    expect(html).not.toMatch(/tagline/i);
  });

  it("renders labeled fields, the name row, and the password hint", () => {
    const html = renderScreen();

    expect(html).toContain(
      '<label class="it-field__label" for="email">Email</label>',
    );
    expect(html).toContain(
      '<input id="email" class="it-field__control" type="email"',
    );
    expect(html).toContain('placeholder="jiya@example.com"');
    expect(html).toMatch(/autocomplete="email"/i);

    expect(html).toContain('class="field-row"');
    expect(html).toContain(
      '<label class="it-field__label" for="first-name">First name</label>',
    );
    expect(html).toContain('placeholder="Jiya"');
    expect(html).toMatch(/autocomplete="given-name"/i);
    expect(html).toContain(
      '<label class="it-field__label" for="last-name">Last name</label>',
    );
    expect(html).toContain('placeholder="Reyes"');
    expect(html).toMatch(/autocomplete="family-name"/i);

    expect(html).toContain(
      '<label class="it-field__label" for="password">Password</label>',
    );
    expect(html).toContain(
      '<input id="password" class="it-field__control" type="password"',
    );
    expect(html).toContain('placeholder="At least 8 characters"');
    expect(html).toMatch(/autocomplete="new-password"/i);
    expect(html).toContain(
      "Use 8 or more characters with a capital, a number and a symbol.",
    );
  });

  it("renders the quiet Already have an account? Sign in link to /sign-in", () => {
    const html = renderScreen();

    expect(html).toContain("Already have an account?");
    expect(html).toContain('href="/sign-in"');
    expect(html).toContain('class="text-action">Sign in</a>');
    expect(html).toContain('class="login-foot"');
  });

  it("shows plain-words field and form errors with danger styling hooks", () => {
    const html = renderScreen({
      fieldErrors: {
        email: "Enter your email address.",
        firstName: "Enter your first name.",
        lastName: "Enter your last name.",
        password: CREATE_ACCOUNT_COPY.passwordHint,
      },
      formError: "An account with this email already exists. Sign in instead.",
    });

    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('aria-describedby="email-error"');
    expect(html).toContain('aria-describedby="first-name-error"');
    expect(html).toContain('aria-describedby="last-name-error"');
    expect(html).toContain('aria-describedby="password-error"');
    expect(html).toContain("Enter your email address.");
    expect(html).toContain('class="login-status is-error" role="alert"');
    expect(html).toContain(
      "An account with this email already exists. Sign in instead.",
    );
  });

  it("keeps the primary action visible and busy while creating the account", () => {
    const html = renderScreen({ pending: true });

    expect(html).toContain('aria-busy="true"');
    expect(html).toMatch(/<button[^>]*disabled=""/);
    expect(html).toContain(">Creating account...</button>");
  });
});

describe("auth form styles", () => {
  it("uses tokens, the two-column name row, 44px targets and visible focus", () => {
    const css = readFileSync(
      new URL("../../styles/sign-in.css", import.meta.url),
      "utf8",
    );

    expect(css).toContain("max-width: var(--phone-width)");
    expect(css).toContain("background: var(--background)");
    expect(css).toContain("min-height: var(--tap-min)");
    expect(css).toContain("border-radius: var(--r-control)");
    expect(css).toContain("grid-template-columns: 1fr 1fr");
    expect(css).toContain("color: var(--danger-ink)");
    expect(css).toContain("border-color: var(--danger)");
    expect(css).toContain("outline: 2px solid var(--focus)");
    expect(css).toContain("outline-offset: 2px");
    expect(css).toContain("prefers-reduced-motion: reduce");
    expect(css).not.toContain("box-shadow:");
    expect(css).not.toContain("border-radius: 999");
  });
});
