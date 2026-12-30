import { readFileSync } from "node:fs";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { mockAccounts } from "@/infrastructure/adapters/mock/seed";
import { BrowseAccountList } from "./browse/browse-account-list";
import { BrowseAccountPreviewLoading } from "./browse/browse-account-preview-loading";
import { BrowseLoading } from "./browse/browse-loading";
import { BrowseShell } from "./browse/browse-shell";
import {
  accountGroupsForFilter,
  buildBrowseAccountsView,
} from "./browse/browse-accounts-view-model";
import { DetailLoading } from "./detail/detail-loading";
import { DetailShell } from "./detail/detail-content";
import { HomeLoading } from "./home/home-loading";
import { HomeShell } from "./home/home-shell";

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    to,
    params,
    children,
    ...rest
  }: {
    to: string;
    params?: { transactionId?: string; accountId?: string };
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

const componentsCss = readFileSync(
  new URL("../styles/components.css", import.meta.url),
  "utf8",
);

const normalize = (value: string) =>
  value.replace(/\s+/g, " ").replace(/\s*:\s*/g, ": ");

const loadingShell = (content: ReactNode) =>
  renderToStaticMarkup(<HomeShell>{content}</HomeShell>);

describe("loading placeholder styles", () => {
  it("uses quiet surface blocks with the 1.6s opacity pulse and reduced-motion fallback", () => {
    const css = normalize(componentsCss);

    expect(css).toContain(".it-skeleton { background: var(--surface);");
    expect(css).toContain(
      "animation: it-skeleton-pulse 1.6s ease-in-out infinite;",
    );
    expect(css).toContain("@keyframes it-skeleton-pulse {");
    expect(css).toContain("opacity: 1;");
    expect(css).toContain("opacity: 0.58;");
    expect(css).toContain("border-radius: var(--r-card);");
    expect(css).toContain("border-radius: var(--r-control);");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(
      /prefers-reduced-motion: reduce[\s\S]*\.it-skeleton \{ animation: none; \}/,
    );
    expect(css).not.toContain("animate-spin");
  });
});

describe("home loading placeholders", () => {
  it("keeps the chrome, heading and Dock with a busy polite skeleton region", () => {
    const html = loadingShell(
      <HomeLoading
        greeting="Good morning"
        name="Jiya"
        monthLabel="November 2026"
      />,
    );

    expect(html).toContain(">Itala</span>");
    expect(html).toContain(">November 2026</span>");
    expect(html).toContain(">Good morning, Jiya</p>");
    expect(html).toContain(">A clear start to your day.</h1>");
    expect(html).toContain('class="home-loading-region" aria-busy="true"');
    expect(html).toContain(
      'class="it-visually-hidden" role="status" aria-live="polite">Loading home</p>',
    );
    expect(html).toContain('class="it-skeleton it-sk-hero"');
    expect(html).toContain(">Recent activity</h2>");
    expect(html).toContain('aria-label="Loading recent activity"');
    expect(html).toContain('aria-busy="true"');
    expect((html.match(/class="it-sk-row"/g) ?? []).length).toBe(3);
    expect(html).toContain('aria-current="page"');
    expect(html).toContain("it-dock");
    expect(html).not.toContain("animate-spin");
  });
});

describe("browse loading placeholders", () => {
  it("keeps the Activity chrome, filter chips, date group and Dock", () => {
    const html = renderToStaticMarkup(
      <BrowseShell>
        <BrowseLoading monthLabel="November 2026" monthName="NOVEMBER" />
      </BrowseShell>,
    );

    expect(html).toContain(">Itala</span>");
    expect(html).toContain(">November 2026</span>");
    expect(html).toContain(">Your money in motion</p>");
    expect(html).toContain(">Browse</h1>");
    expect(html).toContain('aria-label="Browse view"');
    expect(html).toContain('aria-pressed="true">Activity</button>');
    expect(html).toContain('aria-label="Filter activity"');
    expect(html).toContain(">All</button>");
    expect(html).toContain(">Money out</button>");
    expect(html).toContain(">Money in</button>");
    expect(html).toContain(">Splits</button>");
    expect(html).toContain(">Reversed</button>");
    expect(html).toContain(">NOVEMBER · RECENT</p>");
    expect(html).toContain('class="browse-loading-region" aria-busy="true"');
    expect(html).toContain(
      'role="status" aria-live="polite">Loading activity</p>',
    );
    expect(html).toContain('aria-label="Loading activity"');
    expect((html.match(/class="it-sk-row"/g) ?? []).length).toBe(4);
    expect(html).toContain("it-dock--quiet-active");
  });

  it("uses the same placeholders for the Accounts preview loading state", () => {
    const html = renderToStaticMarkup(
      <BrowseShell>
        <BrowseLoading
          initialTab="accounts"
          monthLabel="November 2026"
          monthName="NOVEMBER"
        />
      </BrowseShell>,
    );

    expect(html).toContain('aria-pressed="true">Accounts</button>');
    expect(html).toContain('aria-label="Filter accounts"');
    expect(html).toContain(">All</button>");
    expect(html).toContain(">Assets</button>");
    expect(html).toContain(">Income</button>");
    expect(html).toContain(">Expenses</button>");
    expect(html).toContain(">ASSETS</p>");
    expect(html).toContain(
      'role="status" aria-live="polite">Loading accounts</p>',
    );
    expect(html).toContain('aria-label="Loading accounts"');
    expect((html.match(/class="it-sk-row"/g) ?? []).length).toBe(4);
    expect(html).toContain("it-dock--quiet-active");
  });

  it("renders the quiet preview placeholder while a selected account loads", () => {
    const html = renderToStaticMarkup(
      <BrowseAccountPreviewLoading name="Cash" />,
    );

    expect(html).toContain(
      'class="browse-account-preview browse-account-preview--loading"',
    );
    expect(html).toContain('role="status" aria-live="polite" aria-busy="true"');
    expect(html).toContain('aria-label="Cash preview loading"');
    expect(html).toContain("Loading account preview");
    expect(html).toContain("it-skeleton");
    expect(html).not.toContain("Manage account");
    expect(html).not.toContain("it-btn");
  });

  it("swaps the account preview for placeholders while its activity loads", () => {
    const view = buildBrowseAccountsView(mockAccounts());
    const html = renderToStaticMarkup(
      <BrowseAccountList
        groups={accountGroupsForFilter(view, "all")}
        selectedAccountId="mock-cash"
        previewLoading
        onSelectAccount={() => undefined}
        onClosePreview={() => undefined}
      />,
    );

    expect(html).toContain('aria-label="Cash preview loading"');
    expect(html).toContain("Loading account preview");
    expect(html).not.toContain('aria-label="Cash preview"');
    expect(html).not.toContain("Manage account");
  });
});

describe("detail loading placeholders", () => {
  it("keeps the title, usable back button, Dock and busy polite skeleton lines", () => {
    const html = renderToStaticMarkup(
      <DetailShell>
        <DetailLoading />
      </DetailShell>,
    );

    expect(html).toContain(">One clear record</p>");
    expect(html).toContain(">A closer look</h1>");
    expect(html).toContain('aria-label="Back to Browse"');
    expect(html).toContain('href="/transactions"');
    expect(html).toContain('class="detail-loading-region" aria-busy="true"');
    expect(html).toContain(
      'role="status" aria-live="polite">Loading transaction</p>',
    );
    expect(html).toContain("it-skeleton it-sk-detail-hero");
    expect((html.match(/it-sk-detail-row/g) ?? []).length).toBe(4);
    expect(html).toContain("it-skeleton it-sk-btn");
    expect(html).toContain("it-dock--quiet-active");
    expect(html).not.toContain("animate-spin");
  });
});

describe("loading wiring", () => {
  const read = (relativePath: string) =>
    readFileSync(new URL(relativePath, import.meta.url), "utf8");

  it("wires the screen fallbacks to the shaped placeholders instead of the spinner tile", () => {
    const homeScreen = read("./home/home-screen.tsx");
    const browseScreen = read("./browse/browse-screen.tsx");
    const detailScreen = read("./detail/detail-screen.tsx");

    expect(homeScreen).toContain("<HomeLoading");
    expect(browseScreen).toContain("<BrowseLoading");
    expect(detailScreen).toContain("<DetailLoading");
    expect(detailScreen).toContain("<DetailNotFound");
    expect(detailScreen).not.toContain("LoadingTile");
    expect(homeScreen).not.toContain("LoadingTile");
    expect(browseScreen).not.toContain("LoadingTile");
  });
});
