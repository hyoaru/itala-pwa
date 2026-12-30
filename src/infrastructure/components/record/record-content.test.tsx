import { readFileSync } from "node:fs";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { mockAccounts } from "@/infrastructure/adapters/mock/seed";
import {
  EntryRecordedScreen,
  RecordFormView,
  type RecordFormViewProps,
} from "./record-content";
import {
  initialRecordState,
  setRecordDirection,
  type ConfirmationEntry,
  type RecordState,
} from "./record-view-model";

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

const buildProps = (
  state: RecordState = initialRecordState(mockAccounts()),
  overrides: Partial<RecordFormViewProps> = {},
): RecordFormViewProps => ({
  state,
  accounts: mockAccounts(),
  status: null,
  slideValue: 0,
  isSaving: false,
  onAmountChange: noop,
  onDescriptionChange: noop,
  onOccurredAtChange: noop,
  onDirectionChange: noop,
  onSwapAccounts: noop,
  onFromAccountChange: noop,
  onToAccountChange: noop,
  onToggleSplit: noop,
  onSlideValueChange: noop,
  onSlideComplete: () => true,
  ...overrides,
});

const renderForm = (
  state?: RecordState,
  overrides?: Partial<RecordFormViewProps>,
) => renderToStaticMarkup(<RecordFormView {...buildProps(state, overrides)} />);

const entry: ConfirmationEntry = {
  description: "Weekly groceries",
  amountLabel: "−₱1,250.00",
  accountName: "Cash",
  dateLabel: "Nov 20",
  incoming: false,
};

describe("record form markup", () => {
  it("renders guide 09's flow A order, native inputs, required labels and Dock", () => {
    const html = renderForm();

    expect(html).toContain("screen-head record-top");
    expect(html).toContain(">Record</h1>");
    expect(html).toContain('aria-label="Back to home"');
    expect(html).toContain('href="/dashboard"');
    expect(html).toContain(">Start with the amount.</p>");

    expect(html).toContain('class="amount-panel"');
    expect(html).toContain('for="record-amount">Amount</label>');
    expect(html).toContain("₱");
    expect(html).toContain('class="amount-input"');
    expect(html).toMatch(/inputmode="decimal"/i);
    expect(html).toContain('value="1,250.00"');
    expect(html).toContain('aria-label="Amount in pesos"');

    expect(html).toContain(
      'Description <span class="it-required">Required</span>',
    );
    expect(html).toContain(
      'Date &amp; time <span class="it-required">Required</span>',
    );
    expect(html).toContain('id="record-description"');
    expect(html).toContain('value="Weekly groceries"');
    expect(html).toContain('type="datetime-local"');
    expect(html).toContain('value="2026-11-20T09:41"');
    expect(html).toContain(">Nov 20, 2026 · 9:41 AM</span>");
    expect(html).toContain("datetime-icon");

    expect(html).toContain(">Money out</button>");
    expect(html).toContain(">Money in</button>");
    expect(html).toContain('aria-label="Transaction type"');
    expect(html).toContain(">From pays · To receives</h2>");
    expect(html).toContain(">Switch accounts</button>");
    expect(html).toContain("From pays");
    expect(html).toContain("To receives");
    expect(html).toContain(">Cash</span>");
    expect(html).toContain(">Groceries</span>");
    expect((html.match(/class="it-account-icon"/g) ?? []).length).toBe(2);
    expect(html).toContain('aria-label="From pays account"');
    expect(html).toContain('aria-label="To receives account"');
    expect(html).toContain(">Split across 3 accounts</span>");
    expect(html).toContain('aria-pressed="false"');

    expect(html).toContain('class="it-slide"');
    expect(html).toContain(">Slide to save</span>");
    expect(html).toContain('type="range"');
    expect(html).toContain('aria-label="Slide to save transaction"');
    expect(html).toContain('role="status" aria-live="polite"');
    expect(html).toContain("it-dock--quiet-active");
    expect(html).toContain('aria-current="page"');

    expect(html.indexOf("amount-panel")).toBeLessThan(
      html.indexOf("record-details"),
    );
    expect(html.indexOf("record-details")).toBeLessThan(
      html.indexOf("type-switch"),
    );
    expect(html.indexOf("type-switch")).toBeLessThan(
      html.indexOf("record-section"),
    );
    expect(html.indexOf("record-section")).toBeLessThan(
      html.indexOf("it-slide"),
    );
    expect(html).not.toContain("it-btn--lime");
    expect(html).not.toContain("Save transaction");
  });

  it("renders Money in account flow with Split disabled and values preserved", () => {
    const accounts = mockAccounts();
    const state = setRecordDirection(
      initialRecordState(accounts),
      "in",
      accounts,
    );
    const html = renderForm(state);

    expect(html).toContain(
      '<button type="button" aria-pressed="false">Money out</button>',
    );
    expect(html).toContain(
      '<button type="button" aria-pressed="true">Money in</button>',
    );
    expect(html).toContain(">Salary</span>");
    expect(html).toContain(">Cash</span>");
    expect(html).toContain('value="1,250.00"');
    expect(html).toContain('value="Weekly groceries"');
    expect(html).toContain('value="2026-11-20T09:41"');
    expect(html).toMatch(/disabled=""/);
    expect(html).toContain("Split across 3 accounts");
  });

  it("shows validation status in the quiet error state", () => {
    const html = renderForm(undefined, {
      status: {
        tone: "error",
        message: "Add a description before saving.",
      },
      slideValue: 55,
    });

    expect(html).toContain("record-status is-error");
    expect(html).toContain("Add a description before saving.");
    expect(html).toContain('value="55"');
  });

  it("shows the empty date placeholder when Date & time is empty", () => {
    const state = {
      ...initialRecordState(mockAccounts()),
      occurredAt: "",
    };
    const html = renderForm(state);
    expect(html).toContain(">Choose date &amp; time</span>");
    expect(html).toContain("datetime-value is-empty");
  });
});

describe("entry recorded markup", () => {
  it("renders guide 10's confirmation with saved-amount, Done and See it in Browse", () => {
    const html = renderToStaticMarkup(
      <EntryRecordedScreen entry={entry} onDone={noop} onSeeInBrowse={noop} />,
    );

    expect(html).toContain("record-screen--saved");
    expect(html).toContain("saved-screen");
    expect(html).toContain("it-confirmation is-entering");
    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-labelledby="entry-title"');
    expect(html).toContain("it-confirmation__seal");
    expect(html).toContain(">Entry recorded</p>");
    expect(html).toContain("it-confirmation__amount saved-amount");
    expect(html).toContain("−₱1,250.00");
    expect(html).toContain("<strong>Weekly groceries</strong> · Cash");
    expect(html).toContain("<br/>Nov 20</p>");
    expect(html).toContain('class="it-confirmation__done"');
    expect(html).toContain(">Done</button>");
    expect(html).toContain("See it in Browse");
    expect(html).not.toContain("money-in");
    expect(html).not.toContain("it-dock");
  });

  it("marks positive amounts with money-in and supports an optional note", () => {
    const html = renderToStaticMarkup(
      <EntryRecordedScreen
        entry={{
          description: "Payday",
          amountLabel: "+₱8,000.00",
          accountName: "Cash",
          dateLabel: "Nov 18",
          incoming: true,
          note: "Cash receives ₱8,000.00.",
        }}
        onDone={noop}
        onSeeInBrowse={noop}
      />,
    );

    expect(html).toContain("it-confirmation__amount--in money-in");
    expect(html).toContain("+₱8,000.00");
    expect(html).toContain("it-confirmation__note");
  });

  it("keeps the confirmation entrance on opacity/transform and disables it under reduced motion", () => {
    const componentsCss = readFileSync(
      new URL("../../styles/components.css", import.meta.url),
      "utf8",
    );
    const recordCss = readFileSync(
      new URL("../../styles/record.css", import.meta.url),
      "utf8",
    );

    expect(componentsCss).toContain("--duration-confirm");
    expect(componentsCss).toContain("it-seal-in");
    expect(componentsCss).toContain("transform: scale(0.8) rotate(-7deg)");
    expect(componentsCss).toContain("translateY(8px)");
    expect(componentsCss).toContain("prefers-reduced-motion: reduce");
    expect(componentsCss).toMatch(
      /prefers-reduced-motion: reduce[\s\S]*\.it-confirmation\.is-entering \.it-confirmation__seal[\s\S]*animation: none/,
    );
    expect(recordCss).toContain("prefers-reduced-motion: reduce");
    expect(recordCss).toContain("--delay-confirm-4");
    expect(recordCss).toContain("animation: none");
  });
});
