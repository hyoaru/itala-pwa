/// <reference types="node" />
import { readFileSync } from "node:fs";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { UNVERIFIED_EMAIL_NOTICE, VERIFY_EMAIL_COPY } from "../auth-copy";
import { VerifyEmailScreen } from "./verify-email-screen";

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
  props: Partial<Parameters<typeof VerifyEmailScreen>[0]> = {},
) =>
  renderToStaticMarkup(
    <VerifyEmailScreen email="jiya@example.com" {...props} />,
  );

describe("verify email screen markup", () => {
  it("renders guide 02's quiet layout and copy", () => {
    const html = renderScreen();

    expect(html).toContain("sign-in-screen");
    expect(html).toContain("brand-row");
    expect(html).toContain(">Itala</span>");
    expect(html).toContain(">Check your email</p>");
    expect(html).toContain('class="login-title">Verify your email.</h1>');
    expect(html).toContain("We sent a 6-digit code to jiya@example.com.");
    expect(html).toContain('class="login-form stack-form"');

    expect((html.match(/class="it-btn it-btn--lime"/g) ?? []).length).toBe(1);
    expect(html).toContain(">Verify email</button>");
    expect(html).not.toContain("it-btn--quiet");
    expect(html).not.toContain("badge");
    expect(html).not.toContain("mock");
    expect(html).not.toContain("ledger");
  });

  it("renders the labeled 6-digit Code field, expiry note, and resend link", () => {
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
      "Codes expire after 24 hours. You can send up to 5 new codes an hour.",
    );
    expect(html).toContain("Didn’t get it?");
    expect(html).toContain('class="resend-row"');
    expect(html).toContain('class="text-action"');
    expect(html).toContain(">Send a new code</button>");
  });

  it("renders the quiet Already verified? Sign in link to /sign-in", () => {
    const html = renderScreen();

    expect(html).toContain("Already verified?");
    expect(html).toContain('href="/sign-in"');
    expect(html).toContain('class="text-action">Sign in</a>');
  });

  it("shows plain-words code, resend, and notice states with polite live regions", () => {
    const html = renderScreen({
      fieldError: VERIFY_EMAIL_COPY.codeError,
      formError: VERIFY_EMAIL_COPY.errors.codeIncorrect,
      resendStatus: VERIFY_EMAIL_COPY.resendSent("jiya@example.com"),
      notice: UNVERIFIED_EMAIL_NOTICE,
    });

    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('aria-describedby="code-error"');
    expect(html).toContain('id="code-error"');
    expect(html).toContain("Enter the 6-digit code from your email.");
    expect(html).toContain(
      "That code isn&#x27;t right. Check the 6 digits and try again.",
    );
    expect(html).toContain('class="login-status is-error" role="alert"');
    expect(html).toContain(
      'class="login-status is-status" role="status" aria-live="polite"',
    );
    expect(html).toContain("We sent a new 6-digit code to jiya@example.com.");
    expect(html).toContain(
      'class="notice-block" role="status" aria-live="polite"',
    );
    expect(html).toContain(">Check your email</p>");
    expect(html).toContain(
      "This email isn&#x27;t verified yet. Check your inbox for the code.",
    );
  });

  it("shows a plain-words resend error separately from the sent status", () => {
    const html = renderScreen({
      resendError: VERIFY_EMAIL_COPY.errors.resendLimit,
    });

    expect(html).toContain(
      "You can send up to 5 new codes an hour. Try again a little later.",
    );
    expect(html).toContain('class="login-status is-error" role="alert"');
  });

  it("keeps the primary action visible and busy while verifying or resending", () => {
    const html = renderScreen({ pending: true, resending: true });

    expect(html).toContain('aria-busy="true"');
    expect(html).toMatch(/<button[^>]*type="submit"[^>]*disabled=""/);
    expect(html).toContain(">Verifying...</button>");
    expect(html).toMatch(/<button[^>]*type="button"[^>]*disabled=""/);
    expect(html).toContain(">Sending a new code...</button>");
  });
});

describe("shared auth copy", () => {
  it("keeps guide wording and the 24h / 5-per-hour expiry note in one module", () => {
    expect(VERIFY_EMAIL_COPY.expiryNote).toBe(
      "Codes expire after 24 hours. You can send up to 5 new codes an hour.",
    );
    expect(VERIFY_EMAIL_COPY.intro("jiya@example.com")).toBe(
      "We sent a 6-digit code to jiya@example.com.",
    );
    expect(VERIFY_EMAIL_COPY.resendPrompt).toBe("Didn’t get it?");
    expect(VERIFY_EMAIL_COPY.resendAction).toBe("Send a new code");
    expect(VERIFY_EMAIL_COPY.alreadyVerifiedPrompt).toBe("Already verified?");
  });

  it("keeps the auth styles flat, 44px and token-based", () => {
    const css = readFileSync(
      new URL("../../styles/sign-in.css", import.meta.url),
      "utf8",
    );

    expect(css).toContain(".field-hint");
    expect(css).toContain(".resend-row");
    expect(css).toContain("min-height: var(--tap-min)");
    expect(css).not.toContain("box-shadow:");
    expect(css).not.toContain("border-radius: 999");
  });
});
