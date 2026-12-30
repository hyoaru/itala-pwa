/// <reference types="node" />
import { readFileSync } from "node:fs";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  NEW_PASSWORD_COPY,
  PASSWORD_RESET_START_AGAIN_NOTICE,
} from "../auth-copy";
import { NewPasswordScreen } from "./new-password-screen";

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
  props: Partial<Parameters<typeof NewPasswordScreen>[0]> = {},
) =>
  renderToStaticMarkup(
    <NewPasswordScreen email="jiya@example.com" {...props} />,
  );

describe("new password screen markup", () => {
  it("renders guide 05's quiet layout and copy", () => {
    const html = renderScreen();

    expect(html).toContain("sign-in-screen");
    expect(html).toContain("brand-row");
    expect(html).toContain(">Itala</span>");
    expect(html).toContain(">Check your email</p>");
    expect(html).toContain('class="login-title">Pick a new password.</h1>');
    expect(html).toContain("We sent a 6-digit code to jiya@example.com.");
    expect(html).toContain('class="login-form stack-form"');

    expect((html.match(/class="it-btn it-btn--lime"/g) ?? []).length).toBe(1);
    expect(html).toContain(">Reset password</button>");
    expect(html).not.toContain("it-btn--quiet");
    expect(html).not.toContain("badge");
    expect(html).not.toContain("mock");
    expect(html).not.toContain("ledger");
  });

  it("renders labeled Code, New password and Confirm new password fields with the hint", () => {
    const html = renderScreen();

    expect(html).toContain(
      '<label class="it-field__label" for="code">Code</label>',
    );
    expect(html).toContain(
      '<input id="code" class="it-field__control" type="text"',
    );
    expect(html).toMatch(/inputmode="numeric"/i);
    expect(html).toMatch(/autocomplete="one-time-code"/i);
    expect(html).toMatch(/maxlength="6"/i);
    expect(html).toContain('placeholder="6-digit code"');

    expect(html).toContain(
      '<label class="it-field__label" for="new-password">New password</label>',
    );
    expect(html).toContain(
      '<input id="new-password" class="it-field__control" type="password"',
    );
    expect(html).toContain('placeholder="At least 8 characters"');
    expect(html).toContain(
      '<label class="it-field__label" for="confirm-password">Confirm new password</label>',
    );
    expect(html).toContain(
      '<input id="confirm-password" class="it-field__control" type="password"',
    );
    expect(html).toContain('placeholder="Same password again"');
    expect(html.match(/autocomplete="new-password"/gi)?.length).toBe(2);
    expect(html).toContain(
      "Use 8 or more characters with a capital, a number and a symbol.",
    );
  });

  it("renders the resend row and quiet Back to sign in link to /sign-in", () => {
    const html = renderScreen();

    expect(html).toContain("Didn’t get it?");
    expect(html).toContain('class="resend-row"');
    expect(html).toContain(">Send a new code</button>");
    expect(html).toContain('href="/sign-in"');
    expect(html).toContain('class="text-action">Back to sign in</a>');
    expect(html).toContain('class="login-foot"');
  });

  it("shows plain-words field, form, resend and notice states with live regions", () => {
    const html = renderScreen({
      fieldErrors: {
        code: NEW_PASSWORD_COPY.errors.codeRequired,
        newPassword: NEW_PASSWORD_COPY.errors.passwordRule,
        confirmPassword: NEW_PASSWORD_COPY.errors.passwordMismatch,
      },
      formError: NEW_PASSWORD_COPY.errors.codeIncorrect,
      resendStatus: NEW_PASSWORD_COPY.resendSent("jiya@example.com"),
      resendError: NEW_PASSWORD_COPY.errors.resendLimit,
      notice: PASSWORD_RESET_START_AGAIN_NOTICE,
    });

    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('aria-describedby="code-error"');
    expect(html).toContain('aria-describedby="new-password-error"');
    expect(html).toContain('aria-describedby="confirm-password-error"');
    expect(html).toContain("Enter the 6-digit code from your email.");
    expect(html).toContain(
      "Use 8 or more characters with a capital, a number and a symbol.",
    );
    expect(html).toContain(
      "The passwords don&#x27;t match. Type the same password again.",
    );
    expect(html).toContain(
      "That code isn&#x27;t right. Check the 6 digits and try again.",
    );
    expect(html).toContain('class="login-status is-error" role="alert"');
    expect(html).toContain(
      'class="login-status is-status" role="status" aria-live="polite"',
    );
    expect(html).toContain("We sent a new 6-digit code to jiya@example.com.");
    expect(html).toContain(
      "Too many codes requested. Try again a little later.",
    );
    expect(html).toContain(
      'class="notice-block" role="status" aria-live="polite"',
    );
  });

  it("keeps the primary action and resend control visible and busy while pending", () => {
    const html = renderScreen({ pending: true, resending: true });

    expect(html).toContain('aria-busy="true"');
    expect(html).toMatch(/<button[^>]*type="submit"[^>]*disabled=""/);
    expect(html).toContain(">Resetting password...</button>");
    expect(html).toMatch(/<button[^>]*type="button"[^>]*disabled=""/);
    expect(html).toContain(">Sending a new code...</button>");
  });
});

describe("new password styles", () => {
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
