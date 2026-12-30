import type {
  Account,
  AccountDisplayMetadata,
  Transaction,
  TransactionPosting,
} from "@/domain/entities";
import { deriveTransactionDisplay } from "@/domain/entities";
import { TransactionType } from "@/domain/value-objects";
import {
  accountIconKeyFor,
  accountTypeFor,
  resolveAccountIconKey,
  type AccountIconKey,
  type AccountType,
} from "../ui/account-icon-key";
import { activityDisplayFor } from "../browse/browse-activity-source";

export interface DetailAccountLineView {
  kind: "account";
  key: string;
  label: string;
  value: string;
  icon?: AccountIconKey;
  incoming: boolean;
}

export interface DetailTypeLineView {
  kind: "type";
  key: "type";
  label: "Type";
  value: string;
  incoming: false;
}

export type DetailLineView = DetailAccountLineView | DetailTypeLineView;

export interface DetailNoticeView {
  ariaLabel: string;
  title: string;
  text: string;
  linkLabel: string;
  linkTransactionId: string;
  linkOccurredAt?: Date;
}

export type DetailReverseAction =
  | { kind: "enabled"; label: "Reverse transaction" }
  | { kind: "disabled"; label: "Already reversed" }
  | { kind: "none" };

export interface DetailView {
  description: string;
  heroAriaLabel: string;
  mark: string;
  dateTypeLabel: string;
  amountLabel: string;
  incoming: boolean;
  lines: DetailLineView[];
  explanation: string;
  notice?: DetailNoticeView;
  reverseAction: DetailReverseAction;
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

const LONG_DATE = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  timeZone: "UTC",
});

const formatPesos = (value: string): string =>
  `₱${PESOS.format(Math.abs(Number(value)))}`;

const formatSigned = (
  value: string,
): { label: string; numeric: number; incoming: boolean } => {
  const numeric = Number(value);
  const incoming = numeric > 0;
  return {
    label: `${incoming ? "+" : "−"}₱${PESOS.format(Math.abs(numeric))}`,
    numeric,
    incoming,
  };
};

const joinWithAnd = (items: string[]): string => {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
};

interface ResolvedAccount {
  name: string;
  icon?: AccountIconKey;
}

const resolveAccountType = (account: Account): AccountType =>
  account.type ?? accountTypeFor(account.name);

const resolveAccountMetadata = (
  metadata?: AccountDisplayMetadata,
): ResolvedAccount => {
  if (!metadata || metadata.name.trim().length === 0) {
    return { name: "Deleted account" };
  }
  return {
    name: metadata.name,
    icon: resolveAccountIconKey(metadata.type, metadata.icon),
  };
};

const resolveAccount = (
  account?: Account,
  metadata?: AccountDisplayMetadata,
): ResolvedAccount => {
  if (metadata) return resolveAccountMetadata(metadata);
  if (!account || account.name.trim().length === 0) {
    return { name: "Deleted account" };
  }
  const type = resolveAccountType(account);
  if (account.icon !== undefined) {
    return {
      name: account.name,
      icon: resolveAccountIconKey(type, account.icon),
    };
  }
  if (account.type) {
    return { name: account.name, icon: resolveAccountIconKey(type) };
  }
  return {
    name: account.name,
    icon: accountIconKeyFor(account.name, type),
  };
};

const legacyPostings = (transaction: Transaction): TransactionPosting[] => {
  const magnitude = transaction.amount.trim().replace(/^[+-]/, "");
  const isIncome = transaction.type === TransactionType.Income;
  return [
    {
      accountId: transaction.accountId,
      amount: isIncome ? magnitude : `-${magnitude}`,
    },
  ];
};

interface PostingView {
  accountName: string;
  numeric: number;
  incoming: boolean;
  amountLabel: string;
  plainAmount: string;
}

const buildExplanation = (
  postings: PostingView[],
  typeLabel: string,
  isReversal: boolean,
): string => {
  const paying = postings.filter((posting) => posting.numeric < 0);
  const receiving = postings.filter((posting) => posting.numeric > 0);

  if (isReversal) {
    const received = receiving.map(
      (posting) => `${posting.accountName} receives ${posting.plainAmount}`,
    );
    if (received.length === 0 && paying.length === 0) {
      return "This entry reverses an earlier one.";
    }
    const receivedCopy =
      received.length > 0
        ? `${joinWithAnd(received)}.`
        : "The earlier entry is reversed.";
    const paidCopy =
      paying.length === 1
        ? `${paying[0].accountName} pays it back.`
        : paying.length > 1
          ? `${joinWithAnd(paying.map((posting) => posting.accountName))} pay it back.`
          : "";
    return paidCopy ? `${receivedCopy} ${paidCopy}` : receivedCopy;
  }

  if (typeLabel === "Split") {
    const paid =
      paying.length === 1
        ? `${paying[0].accountName} pays ${paying[0].plainAmount}.`
        : "";
    const received = receiving.map(
      (posting) => `${posting.accountName} receives ${posting.plainAmount}`,
    );
    if (paid && received.length > 0) {
      return `${paid} ${joinWithAnd(received)}.`;
    }
  }

  if (paying.length === 1 && receiving.length === 1) {
    const payer = paying[0];
    const receiver = receiving[0];
    if (typeLabel === "Income") {
      return `Money into ${receiver.accountName}. ${payer.accountName} pays the same amount.`;
    }
    if (typeLabel === "Transfer") {
      return `Money moves from ${payer.accountName} to ${receiver.accountName}.`;
    }
    return `Money out of ${payer.accountName}. ${receiver.accountName} receives the same amount.`;
  }

  if (paying.length === 0 && receiving.length === 1) {
    return `Money into ${receiving[0].accountName}.`;
  }
  if (paying.length === 1 && receiving.length === 0) {
    return `Money out of ${paying[0].accountName}.`;
  }
  return "Money moves between accounts.";
};

export const buildDetailView = (
  transaction: Transaction,
  accounts: readonly Account[],
): DetailView => {
  const accountById = new Map(accounts.map((account) => [account.id, account]));
  const isReversal = Boolean(transaction.reversesTransactionId);
  const postings = transaction.postings?.length
    ? transaction.postings
    : legacyPostings(transaction);
  const accountTypeById = new Map<string, AccountType>();
  for (const account of accounts) {
    accountTypeById.set(account.id, resolveAccountType(account));
  }
  for (const posting of postings) {
    if (posting.account) {
      accountTypeById.set(posting.accountId, posting.account.type);
    }
  }
  const display =
    transaction.display ??
    (transaction.postings?.length
      ? deriveTransactionDisplay(transaction.postings, accountTypeById)
      : activityDisplayFor(transaction));
  const isSplit =
    display.displayKind === "split" || display.displayAccountCount > 2;
  const typeLabel = isReversal
    ? "Reversal"
    : isSplit
      ? "Split"
      : display.displayKind === "income"
        ? "Income"
        : display.displayKind === "transfer"
          ? "Transfer"
          : "Expense";
  const heroAmount = formatSigned(display.displayAmount);

  const postingViews: PostingView[] = postings.map((posting) => {
    const account = resolveAccount(
      accountById.get(posting.accountId),
      posting.account,
    );
    const amount = formatSigned(posting.amount);
    return {
      accountName: account.name,
      numeric: amount.numeric,
      incoming: amount.incoming,
      amountLabel: amount.label,
      plainAmount: formatPesos(posting.amount),
    };
  });

  const lines: DetailLineView[] = postings.map((posting, index) => {
    const account = resolveAccount(
      accountById.get(posting.accountId),
      posting.account,
    );
    const amount = formatSigned(posting.amount);
    return {
      kind: "account",
      key: `account-${posting.accountId}-${index}`,
      label: `${account.name} ${amount.incoming ? "receives" : "pays"}`,
      value: amount.label,
      icon: account.icon,
      incoming: amount.incoming,
    };
  });
  lines.push({
    kind: "type",
    key: "type",
    label: "Type",
    value: typeLabel,
    incoming: false,
  });

  const reversedDate =
    transaction.reversedByOccurredAt ?? transaction.reversedAt;
  const isReversed = Boolean(
    transaction.reversedAt || transaction.reversedByTransactionId,
  );

  let notice: DetailNoticeView | undefined;
  if (transaction.reversesTransactionId) {
    notice = {
      ariaLabel: "Reversal of an earlier entry",
      title: transaction.reversesOccurredAt
        ? `Reversal of ${SHORT_DATE.format(transaction.reversesOccurredAt)}`
        : "Reversal",
      text: "Linked to the original entry.",
      linkLabel: "View original",
      linkTransactionId: transaction.reversesTransactionId,
      linkOccurredAt: transaction.reversesOccurredAt,
    };
  } else if (transaction.reversedByTransactionId) {
    notice = {
      ariaLabel: "Reversed entry",
      title: reversedDate
        ? `Reversed ${SHORT_DATE.format(reversedDate)}`
        : "Reversed",
      text: "Kept in history · removed from lists.",
      linkLabel: "View reversal",
      linkTransactionId: transaction.reversedByTransactionId,
      linkOccurredAt: reversedDate,
    };
  }

  const reverseAction: DetailReverseAction = isReversal
    ? { kind: "none" }
    : isReversed
      ? { kind: "disabled", label: "Already reversed" }
      : { kind: "enabled", label: "Reverse transaction" };

  const longDate = LONG_DATE.format(transaction.occurredAt);
  const heroAriaLabel = isReversal
    ? `${transaction.description} reversal, ${longDate}`
    : reversedDate && transaction.reversedByTransactionId
      ? `${transaction.description}, ${longDate}, ${typeLabel.toLowerCase()}, reversed ${LONG_DATE.format(reversedDate)}`
      : `${transaction.description}, ${longDate}, ${typeLabel.toLowerCase()}`;

  const mark = isReversal
    ? "+"
    : isSplit || display.displayKind === "transfer"
      ? "↗"
      : heroAmount.incoming
        ? "+"
        : "−";

  return {
    description: transaction.description,
    heroAriaLabel,
    mark,
    dateTypeLabel: `${SHORT_DATE.format(transaction.occurredAt)} · ${typeLabel}`,
    amountLabel: heroAmount.label,
    incoming: heroAmount.incoming,
    lines,
    explanation: buildExplanation(postingViews, typeLabel, isReversal),
    notice,
    reverseAction,
  };
};
