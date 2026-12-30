/// <reference types="node" />
import { readFileSync } from "node:fs";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { AccountNotFound } from "../accounts/account-not-found";
import { DetailShell } from "./detail-content";
import { DetailNotFound } from "./detail-not-found";
import { NotFoundState } from "../ui/not-found-state";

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

describe("transaction not found state", () => {
  const html = renderToStaticMarkup(
    <DetailShell>
      <DetailNotFound />
    </DetailShell>,
  );

  it("shows the Not found title, plain transaction copy and one ink Back to Browse action", () => {
    expect(html).toContain(">One clear record</p>");
    expect(html).toContain('<h1 class="page-title">Not found</h1>');
    expect(html).toContain('class="icon-button" aria-label="Back to Browse"');
    expect(html).toContain(
      'class="state-block" role="status" aria-live="polite"',
    );
    expect(html).toContain(
      '<h2 class="state-title">We couldn&#x27;t find that transaction.</h2>',
    );
    expect(html).toContain(
      '<p class="state-copy">It may have been removed, or the link is out of date.</p>',
    );
    expect((html.match(/class="it-btn state-action"/g) ?? []).length).toBe(1);
    expect(html).toContain('href="/transactions"');
    expect(html).toContain(">Back to Browse</a>");
    expect(html).toContain("it-dock--quiet-active");
    expect(html).not.toContain("it-btn--lime");
  });

  it("never exposes raw errors, status codes or the old plain detail-state copy", () => {
    expect(html).not.toContain("404");
    expect(html).not.toContain("500");
    expect(html).not.toContain("Not found.");
    expect(html).not.toContain("detail-state");
    expect(html).not.toContain("message");
    expect(html).not.toContain("Transaction with id");
  });
});

describe("account not found state", () => {
  it("shows the shared block with plain account copy and Back to Browse", () => {
    const html = renderToStaticMarkup(<AccountNotFound />);

    expect(html).toContain('<h1 class="page-title">Not found</h1>');
    expect(html).toContain('aria-label="Back to accounts"');
    expect(html).toContain(
      'class="state-block" role="status" aria-live="polite"',
    );
    expect(html).toContain(
      '<h2 class="state-title">We couldn&#x27;t find that account.</h2>',
    );
    expect(html).toContain(
      '<p class="state-copy">It may have been removed, or the link is out of date.</p>',
    );
    expect((html.match(/class="it-btn state-action"/g) ?? []).length).toBe(1);
    expect(html).toContain('href="/transactions"');
    expect(html).toContain(">Back to Browse</a>");
    expect(html).not.toContain("404");
    expect(html).not.toContain("Account with id");
  });

  it("keeps both not-found kinds on the same shared block", () => {
    for (const kind of ["transaction", "account"] as const) {
      const html = renderToStaticMarkup(<NotFoundState kind={kind} />);
      expect(html).toContain("state-block");
      expect(html).toContain(
        "It may have been removed, or the link is out of date.",
      );
      expect(html).toContain("Back to Browse");
    }
  });
});

describe("detail lookup and not-found wiring", () => {
  const read = (relativePath: string) =>
    readFileSync(new URL(relativePath, import.meta.url), "utf8");

  it("passes the occurred_at lookup key through to the detail query", () => {
    const route = read("../../router/routes/transactions/$transactionId.tsx");
    const screen = read("./detail-screen.tsx");

    expect(route).toContain("occurred_at");
    expect(route).toContain("occurredAt={occurred_at}");
    expect(screen).toContain(
      "findTransaction({ id: transactionId, occurredAt })",
    );
  });

  it("renders the not-found block on lookup failure instead of raw errors", () => {
    const screen = read("./detail-screen.tsx");

    expect(screen).toContain("<DetailNotFound");
    expect(screen).toContain("transactionQuery.isError || !transaction");
    expect(screen).not.toContain("detail-state");
    expect(screen).not.toContain("error.message");
  });
});
