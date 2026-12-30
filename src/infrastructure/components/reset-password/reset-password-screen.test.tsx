/// <reference types="node" />
import { readFileSync } from "node:fs";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  PASSWORD_RESET_START_AGAIN_NOTICE,
  RESET_PASSWORD_COPY,
} from "../auth-copy";
import { ResetPasswordScreen } from "./reset-password-screen";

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
  props: Partial<Parameters<typeof ResetPasswordScreen>[0]> = {},
) => renderToStaticMarkup(<ResetPasswordScreen {...props} />);

describe("reset password screen markup", () => {
  it("renders guide 04's quiet layout and copy", () => {
    const html = renderScreen();

    expect(html).toContain("sign-in-screen");
    expect(html).toContain("brand-row");
    expect(html).toContain(">Itala</span>");
    expect(html).toContain(">A small reset</p>");
    expect(html).toContain('class="login-title">Reset your password.</h1>');
    expect(html).toContain("Enter your email for a 6-digit code.");
    expect(html).toContain('class="login-form stack-form"');

    expect((html.match(/class="it-btn it-btn--lime"/g) ?? []).length).toBe(1);
    expect(html).toContain(">Send reset code</button>");
    expect(html).not.toContain("it-btn--quiet");
    expect(html).not.toContain("badge");
    expect(html).not.toContain("mock");
    expect(html).not.toContain("ledger");
  });

  it("renders a labeled Email field with guide attributes", () => {
    const html = renderScreen();

    expect(html).toContain(
      '<label class="it-field__label" for="email">Email</label>',
    );
    expect(html).toContain(
      '<input id="email" class="it-field__control" type="email"',
    );
    expect(html).toContain('name="email"');
    expect(html).toContain('placeholder="jiya@example.com"');
    expect(html).toMatch(/autocomplete="email"/i);
  });

  it("renders the quiet Back to sign in link to /sign-in", () => {
    const html = renderScreen();

    expect(html).toContain('href="/sign-in"');
    expect(html).toContain('class="text-action">Back to sign in</a>');
    expect(html).toContain('class="login-foot"');
  });

  it("shows polite notices and plain-words danger errors", () => {
    const html = renderScreen({
      fieldErrors: { email: RESET_PASSWORD_COPY.errors.emailRequired },
      formError: RESET_PASSWORD_COPY.errors.userNotFound,
      notice: PASSWORD_RESET_START_AGAIN_NOTICE,
    });

    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('aria-describedby="email-error"');
    expect(html).toContain('id="email-error"');
    expect(html).toContain("Enter your email address.");
    expect(html).toContain('class="login-status is-error" role="alert"');
    expect(html).toContain(
      "We couldn&#x27;t find an account for that email. Check the address and try again.",
    );
    expect(html).toContain(
      'class="notice-block" role="status" aria-live="polite"',
    );
    expect(html).toContain(">Start with your email</p>");
    expect(html).toContain("Enter your email for a fresh 6-digit code.");
  });

  it("keeps the primary action visible and busy while sending the code", () => {
    const html = renderScreen({ pending: true });

    expect(html).toContain('aria-busy="true"');
    expect(html).toMatch(/<button[^>]*type="submit"[^>]*disabled=""/);
    expect(html).toContain(">Sending reset code...</button>");
  });
});

describe("reset password styles", () => {
  it("keeps the auth styles flat, 44px and token-based", () => {
    const css = readFileSync(
      new URL("../../styles/sign-in.css", import.meta.url),
      "utf8",
    );

    expect(css).toContain(".field-hint");
    expect(css).toContain(".resend-row");
    expect(css).toContain("min-height: var(--tap-min)");
    expect(css).toContain("outline: 2px solid var(--focus)");
    expect(css).toContain("outline-offset: 2px");
    expect(css).not.toContain("box-shadow:");
    expect(css).not.toContain("border-radius: 999");
  });
});
