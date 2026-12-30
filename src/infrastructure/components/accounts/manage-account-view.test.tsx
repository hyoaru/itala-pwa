import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ManageAccountView } from "./manage-account-view";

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

const noop = () => undefined;

const renderManage = (
  overrides: Partial<Parameters<typeof ManageAccountView>[0]> = {},
) =>
  renderToStaticMarkup(
    <ManageAccountView
      view={{
        eyebrow: "Cash · Asset",
        balanceLabel: "₱6,500.00",
        typeLabel: "Asset",
      }}
      name="Cash"
      icon="cash"
      onNameChange={noop}
      onIconChange={noop}
      onSubmit={noop}
      onRequestDelete={noop}
      onCancelDelete={noop}
      onConfirmDelete={noop}
      {...overrides}
    />,
  );

describe("manage account view", () => {
  it("renders guide 15's eyebrow, title, back link, name hint, balance, type, picker and actions", () => {
    const html = renderManage();

    expect(html).toContain(">Cash · Asset</p>");
    expect(html).toContain("screen-head form-heading");
    expect(html).toContain(">Manage account</h1>");
    expect(html).toContain('aria-label="Back to accounts"');
    expect(html).toContain('href="/transactions"');
    expect(html).not.toContain(">Accounts<");

    expect(html).toContain('for="account-name">Name</label>');
    expect(html).toContain('value="Cash"');
    expect(html).toContain("Rename it the way you say it.");
    expect(html).toContain("<dt>Current balance</dt>");
    expect(html).toContain("₱6,500.00");
    expect(html).toContain("<dt>Type</dt>");
    expect(html).toContain("<dd>Asset</dd>");

    expect(html).toContain('class="it-icon-picker"');
    expect((html.match(/class="it-icon-option"/g) ?? []).length).toBe(10);
    expect(html).toContain('aria-pressed="true" aria-label="Cash"');

    expect((html.match(/class="it-btn it-btn--lime"/g) ?? []).length).toBe(1);
    expect(html).toContain(">Save changes</button>");
    expect(html).toContain('class="it-btn it-btn--quiet it-btn--danger"');
    expect(html).toContain(">Delete account</button>");
    expect(html).toContain(
      "You&#x27;ll be asked to confirm before this account is removed.",
    );
  });

  it("shows the confirm step before deleting and disables it while deleting", () => {
    const html = renderManage({ confirmingDelete: true, deleting: true });

    expect(html).toContain('role="alertdialog"');
    expect(html).toContain('aria-labelledby="delete-account-title"');
    expect(html).toContain(">Delete this account?</p>");
    expect(html).toContain(
      "It will be hidden from Home, Browse and pickers. Its history stays.",
    );
    expect(html).toContain(">Keep account</button>");
    expect(html).toContain(">Deleting...</button>");
    expect(html).toContain('disabled=""');
  });

  it("shows plain-words update and delete errors and busy save", () => {
    const html = renderManage({
      nameError: "Add a name for this account.",
      formError: "An account with this name already exists.",
      pending: true,
    });

    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain("Add a name for this account.");
    expect(html).toContain('role="alert"');
    expect(html).toContain("An account with this name already exists.");
    expect(html).toContain(">Saving...</button>");
  });
});
