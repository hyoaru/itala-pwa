import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  mockAccounts,
  mockReversedTransactions,
  mockTransactions,
} from "@/infrastructure/adapters/mock/seed";
import { DetailShell, TransactionDetailView } from "./detail-content";
import { buildDetailView } from "./detail-view-model";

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

const viewFor = (
  transactions: ReturnType<typeof mockTransactions>,
  id: string,
) => {
  const transaction = transactions.find((item) => item.id === id);
  if (!transaction) throw new Error(`Missing transaction ${id}`);
  return buildDetailView(transaction, mockAccounts());
};

const renderDetail = (view: ReturnType<typeof buildDetailView>) =>
  renderToStaticMarkup(
    <DetailShell>
      <TransactionDetailView view={view} />
    </DetailShell>,
  );

describe("transaction detail markup", () => {
  it("renders guide 14's Weekly groceries layout with 28px account icons and no edit/delete", () => {
    const html = renderDetail(
      viewFor(mockTransactions(), "mock-txn-groceries"),
    );

    expect(html).toContain(">One clear record</p>");
    expect(html).toContain(">A closer look</h1>");
    expect(html).toContain('aria-label="Back to Browse"');
    expect(html).toContain('href="/transactions"');
    expect(html).not.toContain("Transaction details");
    expect(html).toContain(
      'aria-label="Weekly groceries, November 20, expense"',
    );
    expect(html).toContain(">−</span>");
    expect(html).toContain(">Weekly groceries</h2>");
    expect(html).toContain(">Nov 20 · Expense</p>");
    expect(html).toContain(">−₱1,250.00</p>");
    expect(html).toContain("Cash pays");
    expect(html).toContain("Groceries receives");
    expect(html).toContain("detail-line__amount money-in");
    expect((html.match(/it-account-icon--sm/g) ?? []).length).toBe(2);
    expect(html).toContain(">Type</dt><dd>Expense</dd>");
    expect(html).toContain(
      "Money out of Cash. Groceries receives the same amount.",
    );
    expect(html).toContain(">Reverse transaction</button>");
    expect(html).toContain("it-btn");
    expect(html).toContain("it-dock--quiet-active");
    expect(html).toContain('aria-current="page"');
    expect(html).not.toContain("Edit");
    expect(html).not.toContain("Delete");
    expect(html).not.toContain("badge");
  });

  it("renders guide 18's reversed notice with link, unchanged lines and disabled action", () => {
    const html = renderDetail(
      viewFor(mockReversedTransactions(), "mock-reversed-groceries"),
    );

    expect(html).toContain('aria-label="Reversed entry"');
    expect(html).toContain(">Reversed Nov 22</p>");
    expect(html).toContain(">Kept in history · removed from lists.</p>");
    expect(html).toContain(
      'href="/transactions/mock-reversed-groceries-reversal?occurred_at=2026-11-22T00%3A00%3A00.000Z"',
    );
    expect(html).toContain("View reversal");
    expect(html).toContain("Cash pays");
    expect(html).toContain("Groceries receives");
    expect(html).toContain(
      "Money out of Cash. Groceries receives the same amount.",
    );
    expect(html).toContain("disabled");
    expect(html).toContain(">Already reversed</button>");
    expect(html).not.toContain("Reverse transaction");
  });

  it("renders guide 19's reversal detail with reversed lines, link back, Type Reversal and no action", () => {
    const html = renderDetail(
      viewFor(mockReversedTransactions(), "mock-reversed-groceries-reversal"),
    );

    expect(html).toContain('aria-label="Reversal of an earlier entry"');
    expect(html).toContain(">Reversal of Nov 20</p>");
    expect(html).toContain(">Linked to the original entry.</p>");
    expect(html).toContain(
      'href="/transactions/mock-reversed-groceries?occurred_at=2026-11-20T00%3A00%3A00.000Z"',
    );
    expect(html).toContain("View original");
    expect(html).toContain(">Nov 22 · Reversal</p>");
    expect(html).toContain(">+₱1,250.00</p>");
    expect(html).toContain("Cash receives");
    expect(html).toContain("Groceries pays");
    expect(html).toContain(">Type</dt><dd>Reversal</dd>");
    expect(html).toContain("Cash receives ₱1,250.00. Groceries pays it back.");
    expect(html).not.toContain("Reverse transaction");
    expect(html).not.toContain("Already reversed");
    expect(html).not.toContain("<button");
    expect((html.match(/detail-line__amount money-in/g) ?? []).length).toBe(1);
  });

  it("renders the split flow lines for all three accounts with icons and Type Split", () => {
    const html = renderDetail(viewFor(mockTransactions(), "mock-txn-split"));

    expect(html).toContain("Cash pays");
    expect(html).toContain("−₱850.00");
    expect(html).toContain("Groceries receives");
    expect(html).toContain("+₱600.00");
    expect(html).toContain("Transport receives");
    expect(html).toContain("+₱250.00");
    expect(html).toContain(">Type</dt><dd>Split</dd>");
    expect(html).toContain(
      "Cash pays ₱850.00. Groceries receives ₱600.00 and Transport receives ₱250.00.",
    );
    expect((html.match(/it-account-icon--sm/g) ?? []).length).toBe(3);
  });
});
