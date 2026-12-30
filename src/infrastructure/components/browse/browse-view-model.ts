import type {
  Account,
  AccountDisplayMetadata,
  ReversedTransactionRow,
  Transaction,
} from "@/domain/entities";
import type { TransactionDisplayKind } from "@/domain/value-objects";
import {
  accountIconKeyFor,
  accountTypeFor,
  resolveAccountIconKey,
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

export const formatBrowseMonthLabel = (date: Date): string =>
  MONTH_LABEL.format(date);

export const formatBrowseMonthName = (date: Date): string =>
  MONTH_NAME.format(date).toUpperCase();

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
  metadata?: AccountDisplayMetadata,
) => {
  if (metadata) {
    return {
      name: metadata.name,
      icon: resolveAccountIconKey(metadata.type, metadata.icon),
    };
  }
  const account = accountById.get(displayAccountId);
  if (!account || account.name.trim().length === 0) {
    return {
      name: "Deleted account",
      icon: resolveAccountIconKey("asset"),
    };
  }
  const type = account.type ?? accountTypeFor(account.name);
  if (account.icon !== undefined) {
    return {
      name: account.name,
      icon: resolveAccountIconKey(type, account.icon),
    };
  }
  if (account.type) {
    return { name: account.name, icon: resolveAccountIconKey(type) };
  }
  return { name: account.name, icon: accountIconKeyFor(account.name, type) };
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
      accountById,
      display.displayAccountId,
      display.displayAccount,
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
      accountById,
      row.displayAccountId,
      row.displayAccount,
    );
    const amount = formatSignedAmount(row.displayAmount);
    const dateLabel = SHORT_DATE.format(row.occurredAt);
    const linkDate =
      row.rowType === "original"
        ? row.reversedByOccurredAt
        : row.reversesOccurredAt;
    const linkLabel = row.rowType === "original" ? "Reversed" : "Reversal of";
    const metaLabel = linkDate
      ? `${dateLabel} · ${account.name} · ${linkLabel} ${SHORT_DATE.format(linkDate)}`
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
