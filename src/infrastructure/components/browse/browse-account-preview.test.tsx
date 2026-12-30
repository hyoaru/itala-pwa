import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { mockAccountActivityCopy } from "@/infrastructure/adapters/mock/account-activity";
import { mockAccounts } from "@/infrastructure/adapters/mock/seed";
import { BrowseAccountList } from "./browse-account-list";
import {
  BrowseAccountPreview,
  BrowseAccountPreviewDeleted,
} from "./browse-account-preview";
import {
  accountGroupsForFilter,
  buildBrowseAccountsView,
} from "./browse-accounts-view-model";

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    to,
    params,
    children,
    ...rest
  }: {
    to: string;
    params?: { accountId?: string };
    children?: ReactNode;
    [key: string]: unknown;
  }) => (
    <a
      href={params?.accountId ? `/accounts/${params.accountId}/manage` : to}
      {...rest}
    >
      {children}
    </a>
  ),
}));

const buildView = () =>
  buildBrowseAccountsView(mockAccounts(), mockAccountActivityCopy());

const findRow = (name: string) => {
  const row = buildView()
    .groups.flatMap((group) => group.rows)
    .find((item) => item.name === name);
  if (!row) throw new Error(`Missing row ${name}`);
  return row;
};

describe("browse account preview", () => {
  it("renders the guide 13 summary with icon, name, type, amount, and recent copy", () => {
    const html = renderToStaticMarkup(
      <BrowseAccountPreview row={findRow("Cash")} />,
    );

    expect(html).toContain('role="region"');
    expect(html).toContain('aria-label="Cash preview"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("it-account-icon");
    expect(html).toContain(">Cash</strong>");
    expect(html).toContain(">Asset</span>");
    expect(html).toContain("₱6,500.00");
    expect(html).toContain("Weekly groceries · Bus fare · Nov 12 split");
    expect(html).toContain('href="/accounts/mock-cash/manage"');
    expect(html).toContain(">Manage account</a>");
  });

  it("marks incoming amounts with money-in and expense previews with spent", () => {
    const salary = renderToStaticMarkup(
      <BrowseAccountPreview row={findRow("Salary")} />,
    );
    expect(salary).toContain("browse-account-preview__amount--in");
    expect(salary).toContain("+₱8,000.00");

    const groceries = renderToStaticMarkup(
      <BrowseAccountPreview row={findRow("Groceries")} />,
    );
    expect(groceries).toContain("₱1,250.00");
    expect(groceries).toContain("spent");
  });

  it("renders a plain deleted-account fallback without inventing icon metadata", () => {
    const html = renderToStaticMarkup(<BrowseAccountPreviewDeleted />);

    expect(html).toContain('aria-label="Deleted account preview"');
    expect(html).toContain("Deleted account");
    expect(html).not.toContain("it-account-icon");
  });
});

describe("browse account list preview state", () => {
  const renderList = (selectedAccountId: string | null) =>
    renderToStaticMarkup(
      <BrowseAccountList
        groups={accountGroupsForFilter(buildView(), "all")}
        selectedAccountId={selectedAccountId}
        onSelectAccount={() => undefined}
        onClosePreview={() => undefined}
      />,
    );

  it("presses only the selected row and renders its preview under it", () => {
    const html = renderList("mock-cash");

    expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(html).toContain('aria-label="Cash preview"');
    expect(html).not.toContain('aria-label="Salary preview"');
  });

  it("clears pressed state and preview when closed", () => {
    const html = renderList(null);

    expect(html).not.toContain('aria-pressed="true"');
    expect(html).not.toContain("browse-account-preview");
  });

  it("replaces the preview and pressed row when another account is selected", () => {
    const html = renderList("mock-salary");

    expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(html).toContain('aria-label="Salary preview"');
    expect(html).toContain("+₱8,000.00");
    expect(html).not.toContain('aria-label="Cash preview"');
  });

  it("shows the deleted fallback when the selected id has no remaining metadata", () => {
    const html = renderList("mock-deleted");

    expect(html).not.toContain('aria-pressed="true"');
    expect(html).toContain('aria-label="Deleted account preview"');
    expect(html).toContain("Deleted account");
  });
});
