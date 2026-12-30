import type {
  Account,
  ReversedTransactionRow,
  Transaction,
} from "@/domain/entities";
import type { TransactionDisplayKind } from "@/domain/value-objects";
import {
  formatMonthLabel,
  formatMonthName,
  formatShortDate,
} from "../../formatting/display-date";
import { resolveDisplayAccount } from "../account-display";
import type { AccountIconKey } from "../ui/account-icon-key";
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
  occurredAt: Date;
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

export const formatBrowseMonthLabel = (date: Date): string =>
  formatMonthLabel(date);

export const formatBrowseMonthName = (date: Date): string =>
  formatMonthName(date).toUpperCase();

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

export const buildBrowseView = (
  accounts: readonly Account[],
  transactions: readonly Transaction[],
  reversedRows: readonly ReversedTransactionRow[],
): BrowseView => {
  const accountById = new Map(accounts.map((account) => [account.id, account]));

  const newestFirst = [...transactions].sort(
    (left, right) => right.occurredAt.getTime() - left.occurredAt.getTime(),
  );

  const activityRows: ActivityRow[] = newestFirst.map((transaction) => {
    const display = activityDisplayFor(transaction);
    const account = resolveDisplayAccount(
      accountById.get(display.displayAccountId),
      display.displayAccount,
    );
    const amount = formatSignedAmount(display.displayAmount);
    const isSplit =
      display.displayKind === "split" || display.displayAccountCount > 2;
    const dateLabel = formatShortDate(transaction.occurredAt);
    const metaLabel = isSplit
      ? `${dateLabel} · split across ${display.displayAccountCount}`
      : `${dateLabel} · ${account.name}`;
    return {
      id: transaction.id,
      transactionId: transaction.id,
      occurredAt: transaction.occurredAt,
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

  const reversedActivityRows: BrowseRowView[] = reversedRows.map((row) => {
    const account = resolveDisplayAccount(
      accountById.get(row.displayAccountId),
      row.displayAccount,
    );
    const amount = formatSignedAmount(row.displayAmount);
    const dateLabel = formatShortDate(row.occurredAt);
    const linkDate =
      row.rowType === "original"
        ? row.reversedByOccurredAt
        : row.reversesOccurredAt;
    const linkLabel = row.rowType === "original" ? "Reversed" : "Reversal of";
    const metaLabel = linkDate
      ? `${dateLabel} · ${account.name} · ${linkLabel} ${formatShortDate(linkDate)}`
      : `${dateLabel} · ${account.name}`;
    return {
      id: row.id,
      transactionId: row.transactionId,
      occurredAt: row.occurredAt,
      title: row.description,
      metaLabel,
      icon: account.icon,
      amountLabel: amount.label,
      incoming: amount.incoming,
    };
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
    reversed: reversedActivityRows,
  };

  const dates = [
    ...transactions.map((transaction) => transaction.occurredAt),
    ...reversedRows.map((row) => row.occurredAt),
  ];
  const monthDate = dates.length
    ? new Date(Math.max(...dates.map((date) => date.getTime())))
    : (accounts[0]?.updatedAt ?? new Date());

  return {
    monthLabel: formatBrowseMonthLabel(monthDate),
    monthName: formatBrowseMonthName(monthDate),
    rowsByFilter,
  };
};
