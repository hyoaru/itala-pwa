import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { mockReversedActivityPairs } from "@/infrastructure/adapters/mock/reversed-activity";
import {
  mockAccounts,
  mockTransactions,
} from "@/infrastructure/adapters/mock/seed";
import { BrowseActivityView } from "./browse-activity-view";
import { buildBrowseView, type BrowseFilter } from "./browse-view-model";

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

const noop = () => undefined;

const renderEmpty = (filter: BrowseFilter = "all") =>
  renderToStaticMarkup(
    <BrowseActivityView
      monthLabel="November 2026"
      monthName="NOVEMBER"
      filter={filter}
      rows={[]}
      onFilterChange={noop}
    />,
  );

describe("browse activity empty state", () => {
  it("keeps chips and layout and shows the shared quiet No activity block", () => {
    const html = renderEmpty("all");

    expect(html).toContain('aria-label="Filter activity"');
    expect(html).toContain(">All</button>");
    expect(html).toContain(">Money out</button>");
    expect(html).toContain(">Money in</button>");
    expect(html).toContain(">Splits</button>");
    expect(html).toContain(">Reversed</button>");
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain("NOVEMBER · RECENT");
    expect(html).toContain('class="it-empty-block browse-empty-block"');
    expect(html).toContain(">No activity yet</p>");
    expect(html).toContain(
      "Once you record money in or out, it will show up here.",
    );
    expect(html).not.toContain("browse-list");
    expect(html).not.toContain("it-row");
    expect(html).not.toContain("₱");
  });

  it("keeps the quiet view-specific wording for empty filtered views", () => {
    const html = renderEmpty("out");

    expect(html).toContain(">No activity in this view</p>");
    expect(html).not.toContain("Once you record money in or out");
    expect(html).not.toContain("No activity yet");
  });

  it("keeps normal browse activity rows when activity exists", () => {
    const view = buildBrowseView(
      mockAccounts(),
      mockTransactions(),
      mockReversedActivityPairs(),
    );
    const html = renderToStaticMarkup(
      <BrowseActivityView
        monthLabel={view.monthLabel}
        monthName={view.monthName}
        filter="all"
        rows={view.rowsByFilter.all}
        onFilterChange={noop}
      />,
    );

    expect(html).toContain('aria-label="November transactions"');
    expect(html).toContain("browse-list");
    expect(html).toContain("Weekly groceries");
    expect(html).toContain("−₱1,250.00");
    expect(html).not.toContain("it-empty-block");
  });
});
