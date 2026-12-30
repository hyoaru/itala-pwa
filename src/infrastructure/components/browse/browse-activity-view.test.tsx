import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { ReversedTransactionRow } from "@/domain/entities";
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
    search,
    children,
    ...rest
  }: {
    to: string;
    params?: { transactionId?: string };
    search?: Record<string, string | undefined>;
    children?: ReactNode;
    [key: string]: unknown;
  }) => {
    const query = search?.occurred_at
      ? `?occurred_at=${encodeURIComponent(search.occurred_at)}`
      : "";
    return (
      <a
        href={
          params?.transactionId
            ? `/transactions/${params.transactionId}${query}`
            : to
        }
        {...rest}
      >
        {children}
      </a>
    );
  },
}));

const noop = () => undefined;

const reversedRows = (): ReversedTransactionRow[] => [
  {
    id: "mock-reversed-groceries",
    transactionId: "mock-reversed-groceries",
    description: "Weekly groceries",
    occurredAt: new Date("2026-11-20T00:00:00Z"),
    displayAmount: "-1250.00",
    displayAccountId: "mock-cash",
    displayAccount: {
      id: "mock-cash",
      name: "Cash",
      type: "asset",
      icon: "cash",
    },
    displayKind: "expense",
    displayAccountCount: 2,
    rowType: "original",
    reversedByTransactionId: "mock-reversed-groceries-reversal",
    reversedByOccurredAt: new Date("2026-11-22T00:00:00Z"),
  },
  {
    id: "mock-reversed-groceries-reversal",
    transactionId: "mock-reversed-groceries-reversal",
    description: "Weekly groceries",
    occurredAt: new Date("2026-11-22T00:00:00Z"),
    displayAmount: "1250.00",
    displayAccountId: "mock-cash",
    displayAccount: {
      id: "mock-cash",
      name: "Cash",
      type: "asset",
      icon: "cash",
    },
    displayKind: "reversal",
    displayAccountCount: 2,
    rowType: "reversal",
    reversesTransactionId: "mock-reversed-groceries",
    reversesOccurredAt: new Date("2026-11-20T00:00:00Z"),
  },
];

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
      reversedRows(),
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

  it("renders reversed rows with meta dates and links to detail with occurred_at", () => {
    const view = buildBrowseView(
      mockAccounts(),
      mockTransactions(),
      reversedRows(),
    );
    const html = renderToStaticMarkup(
      <BrowseActivityView
        monthLabel={view.monthLabel}
        monthName={view.monthName}
        filter="reversed"
        rows={view.rowsByFilter.reversed}
        onFilterChange={noop}
      />,
    );

    expect(html).toContain(">Nov 20 · Cash · Reversed Nov 22</span>");
    expect(html).toContain(">Nov 22 · Cash · Reversal of Nov 20</span>");
    expect(html).toContain("−₱1,250.00");
    expect(html).toContain("+₱1,250.00");
    expect(html).toContain("it-row__amount--in");
    expect(html).toContain(
      'href="/transactions/mock-reversed-groceries?occurred_at=2026-11-20T00%3A00%3A00.000Z"',
    );
    expect(html).toContain(
      'href="/transactions/mock-reversed-groceries-reversal?occurred_at=2026-11-22T00%3A00%3A00.000Z"',
    );
  });
});
