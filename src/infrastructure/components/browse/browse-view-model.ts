import type { Account, Transaction } from "@/domain/entities";
import type { TransactionDisplayKind } from "@/domain/value-objects";
import type { ReversedActivityPairFixture } from "@/infrastructure/adapters/mock/reversed-activity";
import {
  accountIconKeyFor,
  accountTypeFor,
  type AccountIconKey,
} from "../ui/account-icon-key";
import { activityDisplayFor } from "./browse-activity-source";

export type BrowseFilter = "all" | "out" | "in" | "splits" | "reversed";

export const BROWSE_FILTERS: readonly {
  key: BrowseFilter;
  label: string;
}[] = [
  { key: "all", label: "All" },
  { key: "out", label: "Money out" },
  { key: "in", label: "Money in" },
  { key: "splits", label: "Splits" },
  { key: "reversed", label: "Reversed" },
];

export interface BrowseRowView {
  id: string;
  transactionId: string;
  title: string;
  metaLabel: string;
  icon: AccountIconKey;
  amountLabel: string;
  incoming: boolean;
}

export interface BrowseView {
  monthLabel: string;
  monthName: string;
  rowsByFilter: Record<BrowseFilter, BrowseRowView[]>;
}

interface ActivityRow extends BrowseRowView {
  displayAmount: string;
  displayKind: TransactionDisplayKind;
  displayAccountCount: number;
}

const PESOS = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const SHORT_DATE = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

const MONTH_LABEL = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const MONTH_NAME = new Intl.DateTimeFormat("en-US", {
  month: "long",
  timeZone: "UTC",
});

const formatSignedAmount = (
  displayAmount: string,
): { label: string; incoming: boolean } => {
  const numeric = Number(displayAmount);
  const incoming = numeric > 0;
  return {
    label: `${incoming ? "+" : "−"}₱${PESOS.format(Math.abs(numeric))}`,
    incoming,
  };
};

const resolveDisplayAccount = (
  accountById: Map<string, Account>,
  displayAccountId: string,
) => {
  const account = accountById.get(displayAccountId);
  const name = account?.name ?? "Deleted account";
  const type = accountTypeFor(name);
  return { name, icon: accountIconKeyFor(name, type) };
};

// Reversed history is a local fixture until backend ticket 09; an empty
// activity read stays empty instead of surfacing fixture rows.
export const visibleReversedPairs = (
  transactions: readonly Transaction[],
  reversedPairs: readonly ReversedActivityPairFixture[],
): readonly ReversedActivityPairFixture[] =>
  transactions.length === 0 ? [] : reversedPairs;

export const buildBrowseView = (
  accounts: readonly Account[],
  transactions: readonly Transaction[],
  reversedPairs: readonly ReversedActivityPairFixture[],
): BrowseView => {
  const accountById = new Map(accounts.map((account) => [account.id, account]));

  const newestFirst = [...transactions].sort(
    (left, right) => right.occurredAt.getTime() - left.occurredAt.getTime(),
  );

  const activityRows: ActivityRow[] = newestFirst.map((transaction) => {
    const display = activityDisplayFor(transaction);
    const account = resolveDisplayAccount(
      accountById,
      display.displayAccountId,
    );
    const amount = formatSignedAmount(display.displayAmount);
    const isSplit =
      display.displayKind === "split" || display.displayAccountCount > 2;
    const dateLabel = SHORT_DATE.format(transaction.occurredAt);
    const metaLabel = isSplit
      ? `${dateLabel} · split across ${display.displayAccountCount}`
      : `${dateLabel} · ${account.name}`;
    return {
      id: transaction.id,
      transactionId: transaction.id,
      title: transaction.description,
      metaLabel,
      icon: account.icon,
      amountLabel: amount.label,
      incoming: amount.incoming,
      displayAmount: display.displayAmount,
      displayKind: display.displayKind,
      displayAccountCount: display.displayAccountCount,
    };
  });

  const reversedRows: BrowseRowView[] = reversedPairs.flatMap((pair) => {
    const originalAccount = resolveDisplayAccount(
      accountById,
      pair.original.display.displayAccountId,
    );
    const reversalAccount = resolveDisplayAccount(
      accountById,
      pair.reversal.display.displayAccountId,
    );
    const originalAmount = formatSignedAmount(
      pair.original.display.displayAmount,
    );
    const reversalAmount = formatSignedAmount(
      pair.reversal.display.displayAmount,
    );
    const originalDate = SHORT_DATE.format(pair.original.occurredAt);
    const reversalDate = SHORT_DATE.format(pair.reversal.occurredAt);
    return [
      {
        id: pair.original.id,
        transactionId: pair.original.transactionId,
        title: pair.original.description,
        metaLabel: `${originalDate} · ${originalAccount.name} · Reversed ${reversalDate}`,
        icon: originalAccount.icon,
        amountLabel: originalAmount.label,
        incoming: originalAmount.incoming,
      },
      {
        id: pair.reversal.id,
        transactionId: pair.reversal.transactionId,
        title: pair.reversal.description,
        metaLabel: `${reversalDate} · ${reversalAccount.name} · Reversal of ${originalDate}`,
        icon: reversalAccount.icon,
        amountLabel: reversalAmount.label,
        incoming: reversalAmount.incoming,
      },
    ];
  });

  const rowsByFilter: Record<BrowseFilter, BrowseRowView[]> = {
    all: activityRows,
    out: activityRows.filter(
      (row) =>
        row.displayKind === "expense" ||
        (row.displayKind === "transfer" && Number(row.displayAmount) < 0),
    ),
    in: activityRows.filter((row) => row.displayKind === "income"),
    splits: activityRows.filter(
      (row) => row.displayKind === "split" || row.displayAccountCount > 2,
    ),
    reversed: reversedRows,
  };

  const dates = [
    ...transactions.map((transaction) => transaction.occurredAt),
    ...reversedPairs.flatMap((pair) => [
      pair.original.occurredAt,
      pair.reversal.occurredAt,
    ]),
  ];
  const monthDate = dates.length
    ? new Date(Math.max(...dates.map((date) => date.getTime())))
    : (accounts[0]?.updatedAt ?? new Date());

  return {
    monthLabel: MONTH_LABEL.format(monthDate),
    monthName: MONTH_NAME.format(monthDate).toUpperCase(),
    rowsByFilter,
  };
};
