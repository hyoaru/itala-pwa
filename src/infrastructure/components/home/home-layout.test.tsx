import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  mockAccounts,
  mockTransactions,
} from "@/infrastructure/adapters/mock/seed";
import { HomeLayout } from "./home-layout";
import { buildHomeView } from "./home-view-model";

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    to,
    params,
    children,
    ...rest
  }: {
    to: string;
    params?: { transactionId?: string };
    children?: ReactNode;
    [key: string]: unknown;
  }) => (
    <a
      href={
        params?.transactionId ? `/transactions/${params.transactionId}` : to
      }
      {...rest}
    >
      {children}
    </a>
  ),
}));

const renderHome = (view: ReturnType<typeof buildHomeView>) =>
  renderToStaticMarkup(
    <HomeLayout greeting="Good morning" name="Jiya" view={view} />,
  );

describe("home layout first-run", () => {
  const firstRun = buildHomeView([], [], new Date("2026-11-20T00:00:00Z"));

  it("renders guide 06's header, empty hero, New account link and quiet activity block", () => {
    const html = renderHome(firstRun);

    expect(html).toContain(">Itala</span>");
    expect(html).toContain(">November 2026</span>");
    expect(html).toContain(">Good morning, Jiya</p>");
    expect(html).toContain(">A clear start to your day.</h1>");

    expect(html).toContain(
      'class="it-card it-card--hero it-card--hero--empty home-first-run"',
    );
    expect(html).toContain('aria-label="Start with an account"');
    expect(html).toContain("<span>Your money</span><span>First step</span>");
    expect(html).toContain(">Start with an account</p>");
    expect(html).toContain("A place to record what comes in and goes out.");

    expect(html).toContain('href="/accounts/new"');
    expect(html).toContain('class="it-btn it-btn--hero home-first-action"');
    expect(html).toContain(">+ New account</a>");
    expect(html).not.toContain("it-btn--lime");

    expect(html).toContain(">Recent activity</h2>");
    expect(html).toContain('class="it-empty-block"');
    expect(html).toContain(">No activity yet</p>");
    expect(html).toContain(
      "Once you record money in or out, it will show up here.",
    );
  });

  it("never shows dummy balances, figures, rows or See all in first run", () => {
    const html = renderHome(firstRun);

    expect(html).not.toContain("₱");
    expect(html).not.toContain("it-card__figure");
    expect(html).not.toContain("it-row");
    expect(html).not.toContain("home-transaction-list");
    expect(html).not.toContain("See all");
    expect(html).not.toContain("What you have");
    expect(html).not.toContain("Across your accounts");
  });
});

describe("home layout normal", () => {
  it("keeps the ink balance hero and recent activity rows with seeded data", () => {
    const view = buildHomeView(mockAccounts(), mockTransactions());
    const html = renderHome(view);

    expect(html).toContain("it-card it-card--hero home-hero");
    expect(html).not.toContain("it-card--hero--empty");
    expect(html).toContain(">₱6,500</p>");
    expect(html).toContain("4 accounts · 3 types");
    expect(html).toContain(">Weekly groceries</span>");
    expect(html).toContain(">Payday</span>");
    expect(html).toContain(">Bus fare</span>");
    expect(html).toContain(">See all</a>");
    expect(html).not.toContain("it-empty-block");
    expect(html).not.toContain("Start with an account");
    expect(html).not.toContain("+ New account");
  });

  it("shows the normal balance hero with the quiet activity block after the first account", () => {
    const [cash] = mockAccounts();
    const view = buildHomeView([cash], []);
    const html = renderHome(view);

    expect(html).toContain("it-card it-card--hero home-hero");
    expect(html).not.toContain("it-card--hero--empty");
    expect(html).toContain(">₱6,500</p>");
    expect(html).toContain("1 account · 1 type");
    expect(html).not.toContain("+ New account");
    expect(html).not.toContain("See all");
    expect(html).toContain(">No activity yet</p>");
    expect(html).toContain(
      "Once you record money in or out, it will show up here.",
    );
  });
});
