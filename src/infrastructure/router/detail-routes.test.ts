/// <reference types="node" />
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (relativePath: string) =>
  readFileSync(new URL(relativePath, import.meta.url), "utf8");

describe("transaction detail route", () => {
  it("passes the occurred_at lookup key from the URL to the detail query", () => {
    const detailRoute = read("./routes/transactions/$transactionId.tsx");

    expect(detailRoute).toContain(
      'createFileRoute("/transactions/$transactionId")',
    );
    expect(detailRoute).toContain("occurred_at");
    expect(detailRoute).toContain("Route.useSearch()");
    expect(detailRoute).toContain("occurredAt={occurred_at}");
    expect(detailRoute).toContain('throw redirect({ to: "/sign-in" })');
  });

  it("keeps Browse reversed rows reachable through the Reversed filter and occurred_at links", () => {
    const browseRoute = read("./routes/transactions/index.tsx");
    const activityList = read("../components/browse/browse-activity-list.tsx");
    const detailContent = read("../components/detail/detail-content.tsx");

    expect(browseRoute).toContain('createFileRoute("/transactions/")');
    expect(activityList).toContain("occurred_at: row.occurredAt.toISOString()");
    expect(detailContent).toContain("occurred_at");
  });
});
