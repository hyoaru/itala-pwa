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
  SWAP_BLOCKED_BY_SPLIT_MESSAGE,
  toggleRecordSplit,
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

  it("renders guide 11's split state with full-width From tile, quiet link and surface split panel", () => {
    const accounts = mockAccounts();
    const state = toggleRecordSplit(initialRecordState(accounts), accounts);
    const html = renderForm(state);

    expect(html).toContain('value="850.00"');
    expect(html).toContain('value="Split"');
    expect(html).toContain('value="2026-11-12T18:15"');
    expect(html).toContain(">Nov 12, 2026 · 6:15 PM</span>");
    expect(html).toContain(
      '<button type="button" aria-pressed="true">Money out</button>',
    );
    expect(html).toContain('class="flow-grid is-split"');
    expect(html).toContain('aria-label="From pays account"');
    expect(html).not.toContain('aria-label="To receives account"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain(">Use one account</span>");
    expect(html).not.toContain(">Split across 3 accounts</span>");

    expect(html).toContain(
      'class="split-panel" aria-label="Split destinations"',
    );
    expect(html).toContain(">Cash pays ₱850.00 · destinations receive</p>");
    expect(html).toContain('aria-label="First destination account"');
    expect(html).toContain('aria-label="Second destination account"');
    expect(html).toContain('aria-label="First destination amount"');
    expect(html).toContain('aria-label="Second destination amount"');
    expect(html).toContain(">Groceries</option>");
    expect(html).toContain(">Transport</option>");
    expect(html).toContain('value="600.00"');
    expect(html).toContain('value="250.00"');
    expect((html.match(/class="it-account-icon"/g) ?? []).length).toBe(3);

    const panelStart = html.indexOf("split-panel");
    const panelHtml = html.slice(
      panelStart,
      html.indexOf("</section>", panelStart),
    );
    expect(panelHtml).not.toContain("it-field__label");
    expect(html.indexOf("quiet-row")).toBeLessThan(html.indexOf("split-panel"));
    expect(html.indexOf("split-panel")).toBeLessThan(html.indexOf("it-slide"));
  });

  it("closes the split panel when switching to Money in without clearing values", () => {
    const accounts = mockAccounts();
    const split = toggleRecordSplit(initialRecordState(accounts), accounts);
    const moneyIn = setRecordDirection(split, "in", accounts);
    const html = renderForm(moneyIn);

    expect(html).not.toContain("split-panel");
    expect(html).toMatch(/disabled=""/);
    expect(html).toContain(">Split across 3 accounts</span>");
    expect(html).toContain('value="850.00"');
    expect(html).toContain('value="Split"');
    expect(html).toContain('value="2026-11-12T18:15"');
    expect(html).toContain(">Salary</span>");
    expect(html).toContain(">Cash</span>");
  });

  it("renders the split Switch accounts block message in plain words", () => {
    const html = renderForm(undefined, {
      status: { tone: "error", message: SWAP_BLOCKED_BY_SPLIT_MESSAGE },
    });

    expect(html).toContain("record-status is-error");
    expect(html).toContain("Turn off the split before switching accounts.");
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

  it("shows the quiet save-failed notice above Slide to save while keeping every value", () => {
    const accounts = mockAccounts();
    const split = toggleRecordSplit(initialRecordState(accounts), accounts);
    const typedState: RecordState = {
      ...split,
      amount: "912.50",
      description: "Market run",
      occurredAt: "2026-11-21T10:15",
    };
    const html = renderForm(typedState, { saveFailed: true });

    expect(html).toContain(
      'class="save-error" role="status" aria-live="polite"',
    );
    expect(html).toContain('class="save-error__title">Couldn&#x27;t save</p>');
    expect(html).toContain(
      'class="save-error__copy">You&#x27;re offline. Your entry is still here — slide to try again.</p>',
    );
    expect(html.indexOf("save-error")).toBeLessThan(html.indexOf("it-slide"));
    expect(html.indexOf("it-slide")).toBeGreaterThan(
      html.indexOf("split-panel"),
    );

    expect(html).toContain('value="912.50"');
    expect(html).toContain('value="Market run"');
    expect(html).toContain('value="2026-11-21T10:15"');
    expect(html).toContain(">Nov 21, 2026 · 10:15 AM</span>");
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain(">Use one account</span>");
    expect(html).toContain("split-panel");
    expect(html).toContain('value="600.00"');
    expect(html).toContain('value="250.00"');
    expect(html).toMatch(/type="range"[^>]*value="0"/);
  });

  it("keeps plain-words validation statuses distinct from the save-failed notice", () => {
    const html = renderForm(undefined, {
      saveFailed: true,
      status: { tone: "error", message: "Add a description before saving." },
    });

    expect(html).toContain("record-status is-error");
    expect(html).toContain("Add a description before saving.");
    expect(html).toContain('class="save-error"');
    expect(html).toContain("Couldn&#x27;t save");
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

  it("renders split context in plain words on Entry recorded", () => {
    const html = renderToStaticMarkup(
      <EntryRecordedScreen
        entry={{
          description: "Split",
          amountLabel: "−₱850.00",
          accountName: "Cash → Groceries + Transport",
          dateLabel: "Nov 12",
          incoming: false,
          note: "Cash pays ₱850.00. Groceries receives ₱600.00 and Transport receives ₱250.00.",
        }}
        onDone={noop}
        onSeeInBrowse={noop}
      />,
    );

    expect(html).toContain("Cash → Groceries + Transport");
    expect(html).toContain("it-confirmation__note");
    expect(html).toContain(
      "Cash pays ₱850.00. Groceries receives ₱600.00 and Transport receives ₱250.00.",
    );
    expect(html).not.toContain("it-confirmation__amount--in");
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
