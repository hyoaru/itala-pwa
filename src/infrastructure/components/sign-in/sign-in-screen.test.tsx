import { readFileSync } from "node:fs";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SignInScreen } from "./sign-in-screen";
import { SESSION_ENDED_NOTICE } from "./sign-in-view-model";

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
  props: Partial<Parameters<typeof SignInScreen>[0]> = {},
) => renderToStaticMarkup(<SignInScreen {...props} />);

describe("sign in screen markup", () => {
  it("renders guide 03's quiet layout and copy", () => {
    const html = renderScreen();

    expect(html).toContain("sign-in-screen");
    expect(html).toContain("brand-row");
    expect(html).toContain(">Itala</span>");
    expect(html).toContain(">A moment for your money</p>");
    expect(html).toContain('class="login-title">Good morning, Jiya.</h1>');
    expect(html).toContain("Welcome back. Let&#x27;s see where you are, then");
    expect(html).toContain("take the day one step at a time.");
    expect(html).toContain('class="login-intro"');
    expect(html).toContain('class="login-form"');

    expect((html.match(/class="it-btn it-btn--lime"/g) ?? []).length).toBe(1);
    expect(html).toContain(">Sign in</button>");
    expect(html).not.toContain("it-btn--quiet");
    expect(html).not.toContain("badge");
    expect(html).not.toContain("mock");
    expect(html).not.toContain("ledger");
  });

  it("renders labeled Email and Password fields with guide attributes", () => {
    const html = renderScreen();

    expect(html).toContain('class="it-field"');
    expect(html).toContain(
      '<label class="it-field__label" for="email">Email</label>',
    );
    expect(html).toContain(
      '<input id="email" class="it-field__control" type="email"',
    );
    expect(html).toContain('name="email"');
    expect(html).toContain('placeholder="jiya@example.com"');
    expect(html).toMatch(/autocomplete="email"/i);
    expect(html).toContain(
      '<label class="it-field__label" for="password">Password</label>',
    );
    expect(html).toContain(
      '<input id="password" class="it-field__control" type="password"',
    );
    expect(html).toContain('name="password"');
    expect(html).toContain('placeholder="Your password"');
    expect(html).toMatch(/autocomplete="current-password"/i);
  });

  it("renders quiet Reset password and Create account link seams", () => {
    const html = renderScreen();

    expect(html).toContain('href="/forgot-password"');
    expect(html).toContain('class="text-action">Reset password</a>');
    expect(html).toContain('href="/sign-up"');
    expect(html).toContain('class="text-action">Create account</a>');
    expect(html).toContain("New to Itala?");
    expect(html).toContain('class="login-foot"');
  });

  it("renders the keep-signed-in checkbox as a quiet labeled control", () => {
    const checkedHtml = renderScreen({ keepSignedIn: true });
    expect(checkedHtml).toContain(
      '<label class="remember" for="keep-signed-in">',
    );
    expect(checkedHtml).toContain(
      '<input id="keep-signed-in" type="checkbox" name="remember" checked=""/>',
    );
    expect(checkedHtml).toContain("Keep me signed in");
    expect(checkedHtml).toContain('checked=""');

    const uncheckedHtml = renderScreen({ keepSignedIn: false });
    expect(uncheckedHtml).not.toContain('checked=""');
  });

  it("shows field and form errors in plain words with danger styling hooks", () => {
    const html = renderScreen({
      fieldErrors: {
        email: "Enter your email address.",
        password: "Enter your password.",
      },
      formError: "That email or password isn't right. Try again.",
    });

    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('aria-describedby="email-error"');
    expect(html).toContain('aria-describedby="password-error"');
    expect(html).toContain('id="email-error"');
    expect(html).toContain("Enter your email address.");
    expect(html).toContain("Enter your password.");
    expect(html).toContain('class="login-status is-error" role="alert"');
    expect(html).toContain(
      "That email or password isn&#x27;t right. Try again.",
    );
  });

  it("renders the ticket 16 notice slot between the hero and the form", () => {
    const html = renderScreen({ notice: SESSION_ENDED_NOTICE });

    expect(html).toContain(
      'class="notice-block" role="status" aria-live="polite"',
    );
    expect(html).toContain(">Your session ended</p>");
    expect(html).toContain("Sign in again to pick up where you left off.");
    expect(html.indexOf("login-hero")).toBeLessThan(
      html.indexOf("notice-block"),
    );
    expect(html.indexOf("notice-block")).toBeLessThan(
      html.indexOf("login-form"),
    );
  });

  it("does not show the session-ended notice on a normal sign-in visit", () => {
    const html = renderScreen();

    expect(html).not.toContain("Your session ended");
    expect(html).not.toContain("Sign in again to pick up where you left off.");
    expect(html).not.toContain("notice-block");
  });

  it("keeps the primary action visible and busy while submitting", () => {
    const html = renderScreen({ pending: true });

    expect(html).toContain('aria-busy="true"');
    expect(html).toMatch(/<button[^>]*disabled=""/);
    expect(html).toContain(">Signing in...</button>");
  });

  it("renders prefilled test-auth fields when the route supplies them", () => {
    const html = renderScreen({
      email: "qa@example.test",
      password: "dummy-test-password",
    });

    expect(html).toContain('value="qa@example.test"');
    expect(html).toContain('value="dummy-test-password"');
  });
});

describe("sign in styles", () => {
  it("uses the design tokens, quiet surfaces, 44px targets and visible focus", () => {
    const css = readFileSync(
      new URL("../../styles/sign-in.css", import.meta.url),
      "utf8",
    );

    expect(css).toContain("max-width: var(--phone-width)");
    expect(css).toContain("background: var(--background)");
    expect(css).toContain("min-height: var(--tap-min)");
    expect(css).toContain("border-radius: var(--r-control)");
    expect(css).toContain("background: var(--surface)");
    expect(css).toContain("color: var(--danger-ink)");
    expect(css).toContain("border-color: var(--danger)");
    expect(css).toContain("outline: 2px solid var(--focus)");
    expect(css).toContain("outline-offset: 2px");
    expect(css).toContain("prefers-reduced-motion: reduce");
    expect(css).not.toContain("box-shadow:");
    expect(css).not.toContain("border-radius: 999");
  });
});
