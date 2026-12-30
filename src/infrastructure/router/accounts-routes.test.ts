/// <reference types="node" />
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (relativePath: string) =>
  readFileSync(new URL(relativePath, import.meta.url), "utf8");

describe("account management routes", () => {
  it("registers New account and Manage account in the generated route tree", () => {
    const routeTree = read("./routeTree.gen.ts");

    expect(routeTree).toMatch(/id:\s*["']\/accounts\/new["']/);
    expect(routeTree).toMatch(/path:\s*["']\/accounts\/new["']/);
    expect(routeTree).toMatch(/id:\s*["']\/accounts\/\$accountId\/manage["']/);
    expect(routeTree).toMatch(
      /path:\s*["']\/accounts\/\$accountId\/manage["']/,
    );
  });

  it("guards both screens with the existing sign-in redirect and renders the wired screens", () => {
    const newRoute = read("./routes/accounts/new.tsx");
    const manageRoute = read("./routes/accounts/$accountId/manage.tsx");

    expect(newRoute).toContain('createFileRoute("/accounts/new")');
    expect(newRoute).toContain('throw redirect({ to: "/sign-in" })');
    expect(newRoute).toContain("<NewAccountScreen />");

    expect(manageRoute).toContain(
      'createFileRoute("/accounts/$accountId/manage")',
    );
    expect(manageRoute).toContain('throw redirect({ to: "/sign-in" })');
    expect(manageRoute).toContain("ManageAccountScreen");
    expect(manageRoute).toContain("Route.useParams()");
  });

  it("keeps Browse Accounts reachable through the accounts view search seam", () => {
    const browseRoute = read("./routes/transactions/index.tsx");

    expect(browseRoute).toContain('search.view === "accounts"');
    expect(browseRoute).toContain(
      'initialTab={view === "accounts" ? "accounts" : undefined}',
    );
  });
});
