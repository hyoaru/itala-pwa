import type { Account } from "@/domain/entities";
import { toMinor, toPlain } from "@/infrastructure/forms/money";
import {
  accountIconKeyFor,
  accountTypeFor,
  resolveAccountIconKey,
  type AccountIconKey,
  type AccountType,
} from "../ui/account-icon-key";

export type RecordDirection = "out" | "in";

export type RecordStatusTone = "info" | "error";

export interface RecordStatus {
  tone: RecordStatusTone;
  message: string;
}

export interface RecordState {
  direction: RecordDirection;
  amount: string;
  description: string;
  occurredAt: string;
  fromAccountId: string;
  toAccountId: string;
  splitActive: boolean;
}

export interface RecordPostingPayload {
  accountId: string;
  amount: string;
}

export interface RecordPayload {
  description: string;
  occurredAt: string;
  postings: RecordPostingPayload[];
}

export type RecordValidation =
  { ok: true; payload: RecordPayload } | { ok: false; message: string };

export interface ConfirmationEntry {
  description: string;
  amountLabel: string;
  accountName: string;
  dateLabel: string;
  incoming: boolean;
  note?: string;
}

export interface RecordAccountTileView {
  id: string;
  name: string;
  icon?: AccountIconKey;
}

export interface SaveAttempt {
  fingerprint: string;
  key: string;
}

export const RECORD_SAMPLE = {
  amount: "1,250.00",
  description: "Weekly groceries",
  occurredAt: "2026-11-20T09:41",
} as const;

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const resolveAccountType = (account: Account): AccountType =>
  account.type ?? accountTypeFor(account.name);

const resolveAccountIcon = (account: Account): AccountIconKey => {
  const type = resolveAccountType(account);
  if (account.icon !== undefined) {
    return resolveAccountIconKey(type, account.icon);
  }
  if (account.type) {
    return resolveAccountIconKey(type);
  }
  return accountIconKeyFor(account.name, type);
};

const accountByName = (
  accounts: readonly Account[],
  name: string,
): Account | undefined =>
  accounts.find(
    (account) => account.name.trim().toLowerCase() === name.toLowerCase(),
  );

export const defaultAccountIdsFor = (
  direction: RecordDirection,
  accounts: readonly Account[],
): { fromAccountId: string; toAccountId: string } => {
  const names =
    direction === "in"
      ? (["Salary", "Cash"] as const)
      : (["Cash", "Groceries"] as const);
  const from = accountByName(accounts, names[0]) ?? accounts[0];
  const to =
    accountByName(accounts, names[1]) ??
    accounts.find((account) => account.id !== from?.id);
  return {
    fromAccountId: from?.id ?? "",
    toAccountId: to?.id ?? "",
  };
};

export const initialRecordState = (
  accounts: readonly Account[],
): RecordState => ({
  direction: "out",
  amount: RECORD_SAMPLE.amount,
  description: RECORD_SAMPLE.description,
  occurredAt: RECORD_SAMPLE.occurredAt,
  ...defaultAccountIdsFor("out", accounts),
  splitActive: false,
});

export const setRecordDirection = (
  state: RecordState,
  direction: RecordDirection,
  accounts: readonly Account[],
): RecordState => {
  if (state.direction === direction) return state;
  return {
    ...state,
    direction,
    ...defaultAccountIdsFor(direction, accounts),
    splitActive: direction === "in" ? false : state.splitActive,
  };
};

export const swapRecordAccounts = (state: RecordState): RecordState => ({
  ...state,
  fromAccountId: state.toAccountId,
  toAccountId: state.fromAccountId,
});

export const formatAmountInput = (raw: string): string => {
  const cleaned = raw.replace(/,/g, "").replace(/[^\d.]/g, "");
  if (!cleaned) return "";
  const dotIndex = cleaned.indexOf(".");
  const hasDot = dotIndex >= 0;
  const wholeRaw = (hasDot ? cleaned.slice(0, dotIndex) : cleaned).replace(
    /^0+(?=\d)/,
    "",
  );
  const fractionRaw = hasDot
    ? cleaned
        .slice(dotIndex + 1)
        .replace(/\./g, "")
        .slice(0, 2)
    : "";
  const wholeDigits = wholeRaw === "" ? (hasDot ? "0" : "") : wholeRaw;
  const grouped = wholeDigits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return hasDot ? `${grouped}.${fractionRaw}` : grouped;
};

export const amountToMinor = (amount: string): bigint | null => {
  const normalized = amount.replace(/,/g, "").trim();
  if (!/^\d+(\.\d{0,2})?$/.test(normalized)) return null;
  const minor = toMinor(normalized);
  return minor > 0n ? minor : null;
};

export const formatPesosFromMinor = (minor: bigint): string => {
  const plain = toPlain(minor < 0n ? -minor : minor);
  const [whole, fraction] = plain.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `₱${grouped}.${fraction}`;
};

export const formatDateTimeDisplay = (value: string): string => {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value);
  if (!match) return "";
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hourValue = Number(match[4]);
  const minute = match[5];
  if (
    !Number.isInteger(year) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hourValue > 23 ||
    Number(minute) > 59
  ) {
    return "";
  }
  const hour = hourValue % 12 || 12;
  const suffix = hourValue >= 12 ? "PM" : "AM";
  return `${MONTHS[month - 1]} ${day}, ${year} · ${hour}:${minute} ${suffix}`;
};

export const formatSavedDate = (value: string): string => {
  const match = /^(\d{4})-(\d{2})-(\d{2})T/.exec(value);
  if (!match) return "";
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return "";
  return `${MONTHS[month - 1]} ${day}`;
};

export const toOccurredAt = (value: string): string => {
  if (!value.trim()) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString();
};

export const validateRecordForm = (state: RecordState): RecordValidation => {
  const description = state.description.trim();
  const missingDescription = description.length === 0;
  const missingDate = state.occurredAt.trim().length === 0;
  if (missingDescription && missingDate) {
    return {
      ok: false,
      message: "Add a description and a date and time before saving.",
    };
  }
  if (missingDescription) {
    return { ok: false, message: "Add a description before saving." };
  }
  if (missingDate) {
    return {
      ok: false,
      message: "Choose a date and time before saving.",
    };
  }
  const minor = amountToMinor(state.amount);
  if (minor === null) {
    return { ok: false, message: "Add an amount over ₱0.00." };
  }
  if (!state.fromAccountId || !state.toAccountId) {
    return { ok: false, message: "Choose both accounts before saving." };
  }
  if (state.fromAccountId === state.toAccountId) {
    return { ok: false, message: "Choose two different accounts." };
  }
  const occurredAt = toOccurredAt(state.occurredAt);
  if (!occurredAt) {
    return {
      ok: false,
      message: "Choose a date and time before saving.",
    };
  }
  const magnitude = toPlain(minor);
  return {
    ok: true,
    payload: {
      description,
      occurredAt,
      postings: [
        { accountId: state.fromAccountId, amount: `-${magnitude}` },
        { accountId: state.toAccountId, amount: magnitude },
      ],
    },
  };
};

export const fingerprintRecordPayload = (payload: RecordPayload): string =>
  JSON.stringify({
    description: payload.description,
    occurredAt: payload.occurredAt,
    postings: payload.postings.map((posting) => ({
      accountId: posting.accountId,
      amount: posting.amount,
    })),
  });

export const attemptKeyFor = (
  previous: SaveAttempt | null,
  fingerprint: string,
  generate: () => string,
): SaveAttempt => {
  if (previous && previous.fingerprint === fingerprint) return previous;
  return { fingerprint, key: generate() };
};

export const buildConfirmationEntry = (
  state: RecordState,
  accounts: readonly Account[],
): ConfirmationEntry => {
  const minor = amountToMinor(state.amount) ?? 0n;
  const incoming = state.direction === "in";
  const accountId = incoming ? state.toAccountId : state.fromAccountId;
  const account = accounts.find((item) => item.id === accountId);
  return {
    description: state.description.trim(),
    amountLabel: `${incoming ? "+" : "−"}${formatPesosFromMinor(minor)}`,
    accountName: account?.name ?? "Account",
    dateLabel: formatSavedDate(state.occurredAt),
    incoming,
  };
};

export const formatBrowseRecordedNote = (entry: ConfirmationEntry): string =>
  `Just recorded: ${entry.description} · ${entry.amountLabel} · ${entry.accountName}.`;

export const accountTileFor = (
  accounts: readonly Account[],
  accountId: string,
): RecordAccountTileView => {
  const account = accounts.find((item) => item.id === accountId);
  if (!account) {
    return { id: "", name: "Choose account" };
  }
  return {
    id: account.id,
    name: account.name,
    icon: resolveAccountIcon(account),
  };
};
