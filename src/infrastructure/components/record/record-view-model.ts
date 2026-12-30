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

export interface RecordSplitDestination {
  id: string;
  accountId: string;
  amount: string;
}

export interface RecordState {
  direction: RecordDirection;
  amount: string;
  description: string;
  occurredAt: string;
  fromAccountId: string;
  toAccountId: string;
  splitActive: boolean;
  splitDestinations: RecordSplitDestination[];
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

export const RECORD_SPLIT_SAMPLE = {
  amount: "850.00",
  description: "Split",
  occurredAt: "2026-11-12T18:15",
  destinations: [
    { accountName: "Groceries", amount: "600.00" },
    { accountName: "Transport", amount: "250.00" },
  ],
} as const;

export const MAX_RECORD_POSTINGS = 32;
export const MAX_SPLIT_DESTINATIONS = MAX_RECORD_POSTINGS - 1;

export const SWAP_BLOCKED_BY_SPLIT_MESSAGE =
  "Turn off the split before switching accounts.";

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

const pickByNameOrFirst = (
  accounts: readonly Account[],
  name: string,
): Account | undefined => accountByName(accounts, name) ?? accounts[0];

export const defaultAccountIdsFor = (
  direction: RecordDirection,
  accounts: readonly Account[],
): { fromAccountId: string; toAccountId: string } => {
  if (direction === "in") {
    const incomeAccounts = accounts.filter(
      (account) => resolveAccountType(account) === "income",
    );
    const assetAccounts = accounts.filter(
      (account) => resolveAccountType(account) === "asset",
    );
    if (incomeAccounts.length > 0 && assetAccounts.length > 0) {
      const from = pickByNameOrFirst(incomeAccounts, "Salary");
      const to = pickByNameOrFirst(
        assetAccounts.filter((account) => account.id !== from?.id),
        "Cash",
      );
      if (from && to) {
        return { fromAccountId: from.id, toAccountId: to.id };
      }
    }
  }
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

export const defaultSplitDestinationsFor = (
  accounts: readonly Account[],
  fromAccountId: string = defaultAccountIdsFor("out", accounts).fromAccountId,
): RecordSplitDestination[] => {
  const fallbackAccounts = accounts.filter(
    (account) => account.id !== fromAccountId,
  );
  return RECORD_SPLIT_SAMPLE.destinations.map((sample, index) => {
    const matched = accountByName(accounts, sample.accountName);
    const preferred =
      matched && matched.id !== fromAccountId
        ? matched
        : (fallbackAccounts[index] ??
          fallbackAccounts[0] ??
          accounts[index] ??
          accounts[0]);
    return {
      id: `split-${index + 1}`,
      accountId: preferred?.id ?? "",
      amount: sample.amount,
    };
  });
};

export const initialRecordState = (
  accounts: readonly Account[],
): RecordState => {
  const accountsForDirection = defaultAccountIdsFor("out", accounts);
  return {
    direction: "out",
    amount: RECORD_SAMPLE.amount,
    description: RECORD_SAMPLE.description,
    occurredAt: RECORD_SAMPLE.occurredAt,
    ...accountsForDirection,
    splitActive: false,
    splitDestinations: defaultSplitDestinationsFor(
      accounts,
      accountsForDirection.fromAccountId,
    ),
  };
};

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

const isUntouchedSingleSample = (
  state: RecordState,
  accounts: readonly Account[],
): boolean => {
  const defaults = defaultAccountIdsFor("out", accounts);
  const splitDestinations = defaultSplitDestinationsFor(
    accounts,
    defaults.fromAccountId,
  );
  return (
    state.direction === "out" &&
    state.amount === RECORD_SAMPLE.amount &&
    state.description === RECORD_SAMPLE.description &&
    state.occurredAt === RECORD_SAMPLE.occurredAt &&
    state.fromAccountId === defaults.fromAccountId &&
    state.toAccountId === defaults.toAccountId &&
    state.splitDestinations.length === splitDestinations.length &&
    state.splitDestinations.every(
      (destination, index) =>
        destination.accountId === splitDestinations[index]?.accountId &&
        destination.amount === splitDestinations[index]?.amount,
    )
  );
};

export const toggleRecordSplit = (
  state: RecordState,
  accounts: readonly Account[],
): RecordState => {
  if (state.direction === "in") return state;
  if (state.splitActive) return { ...state, splitActive: false };
  if (!isUntouchedSingleSample(state, accounts)) {
    return { ...state, splitActive: true };
  }
  const fromAccountId = defaultAccountIdsFor("out", accounts).fromAccountId;
  return {
    ...state,
    splitActive: true,
    amount: RECORD_SPLIT_SAMPLE.amount,
    description: RECORD_SPLIT_SAMPLE.description,
    occurredAt: RECORD_SPLIT_SAMPLE.occurredAt,
    fromAccountId,
    splitDestinations: defaultSplitDestinationsFor(accounts, fromAccountId),
  };
};

export const updateSplitDestination = (
  state: RecordState,
  index: number,
  patch: Partial<Omit<RecordSplitDestination, "id">>,
): RecordState => ({
  ...state,
  splitDestinations: state.splitDestinations.map((destination, position) =>
    position === index ? { ...destination, ...patch } : destination,
  ),
});

export const addSplitDestination = (
  state: RecordState,
  accounts: readonly Account[],
): RecordState => {
  if (state.splitDestinations.length >= MAX_SPLIT_DESTINATIONS) return state;
  const last = state.splitDestinations[state.splitDestinations.length - 1];
  const fallback =
    accounts.find((account) => account.id !== state.fromAccountId) ??
    accounts[0];
  const nextNumber =
    state.splitDestinations.reduce((highest, destination) => {
      const match = /^split-(\d+)$/.exec(destination.id);
      return match ? Math.max(highest, Number(match[1])) : highest;
    }, 0) + 1;
  return {
    ...state,
    splitDestinations: [
      ...state.splitDestinations,
      {
        id: `split-${nextNumber}`,
        accountId: last?.accountId ?? fallback?.id ?? "",
        amount: "",
      },
    ],
  };
};

export const removeSplitDestination = (
  state: RecordState,
  index: number,
): RecordState => {
  if (state.splitDestinations.length <= 1) return state;
  return {
    ...state,
    splitDestinations: state.splitDestinations.filter(
      (_destination, position) => position !== index,
    ),
  };
};

export const splitAccountCountFor = (state: RecordState): number =>
  Math.max(2, state.splitDestinations.length + 1);

export const splitToggleLabelFor = (state: RecordState): string =>
  state.splitActive
    ? "Use one account"
    : `Split across ${splitAccountCountFor(state)} accounts`;

export const swapRecordAccounts = (state: RecordState): RecordState =>
  state.splitActive
    ? state
    : {
        ...state,
        fromAccountId: state.toAccountId,
        toAccountId: state.fromAccountId,
      };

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

export const splitCaptionFor = (
  state: RecordState,
  accounts: readonly Account[],
): string => {
  const from = accounts.find((account) => account.id === state.fromAccountId);
  const fromName = from?.name ?? "Choose account";
  const total = amountToMinor(state.amount) ?? 0n;
  return `${fromName} pays ${formatPesosFromMinor(total)} · destinations receive`;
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

const validateSplitForm = (
  state: RecordState,
  occurredAt: string,
): RecordValidation => {
  const total = amountToMinor(state.amount);
  if (total === null) {
    return { ok: false, message: "Add an amount over ₱0.00." };
  }
  if (state.fromAccountId.trim().length === 0) {
    return {
      ok: false,
      message: "Choose the account that pays before saving.",
    };
  }
  if (state.splitDestinations.length === 0) {
    return { ok: false, message: "Add a destination before saving." };
  }
  if (1 + state.splitDestinations.length > MAX_RECORD_POSTINGS) {
    return {
      ok: false,
      message: `A split can have up to ${MAX_RECORD_POSTINGS} postings.`,
    };
  }
  if (
    state.splitDestinations.some(
      (destination) => destination.accountId.trim().length === 0,
    )
  ) {
    return {
      ok: false,
      message: "Choose an account for every destination before saving.",
    };
  }
  if (
    state.splitDestinations.some(
      (destination) => destination.accountId === state.fromAccountId,
    )
  ) {
    return {
      ok: false,
      message: "A destination can't be the same account that pays.",
    };
  }
  let shareTotal = 0n;
  const shares: { accountId: string; minor: bigint }[] = [];
  for (const destination of state.splitDestinations) {
    const minor = amountToMinor(destination.amount);
    if (minor === null) {
      return {
        ok: false,
        message: "Add an amount over ₱0.00 for each destination.",
      };
    }
    shareTotal += minor;
    shares.push({ accountId: destination.accountId, minor });
  }
  if (shareTotal !== total) {
    return {
      ok: false,
      message: `Split amounts need to add up to ${formatPesosFromMinor(total)}.`,
    };
  }
  return {
    ok: true,
    payload: {
      description: state.description.trim(),
      occurredAt,
      postings: [
        { accountId: state.fromAccountId, amount: `-${toPlain(total)}` },
        ...shares.map((share) => ({
          accountId: share.accountId,
          amount: toPlain(share.minor),
        })),
      ],
    },
  };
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
  const occurredAt = toOccurredAt(state.occurredAt);
  if (!occurredAt) {
    return {
      ok: false,
      message: "Choose a date and time before saving.",
    };
  }
  if (state.splitActive && state.direction === "out") {
    return validateSplitForm(state, occurredAt);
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

const joinWithAnd = (items: string[]): string => {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
};

const buildSplitConfirmation = (
  state: RecordState,
  accounts: readonly Account[],
): ConfirmationEntry => {
  const minor = amountToMinor(state.amount) ?? 0n;
  const from = accounts.find((item) => item.id === state.fromAccountId);
  const fromName = from?.name ?? "Account";
  const destinationViews = state.splitDestinations.map((destination) => {
    const account = accounts.find((item) => item.id === destination.accountId);
    return {
      name: account?.name ?? "Account",
      minor: amountToMinor(destination.amount) ?? 0n,
    };
  });
  const destinationNames = destinationViews.map(
    (destination) => destination.name,
  );
  const shares = destinationViews.map(
    (destination) =>
      `${destination.name} receives ${formatPesosFromMinor(destination.minor)}`,
  );
  return {
    description: state.description.trim(),
    amountLabel: `−${formatPesosFromMinor(minor)}`,
    accountName: `${fromName} → ${destinationNames.join(" + ")}`,
    dateLabel: formatSavedDate(state.occurredAt),
    incoming: false,
    note: `${fromName} pays ${formatPesosFromMinor(minor)}. ${joinWithAnd(shares)}.`,
  };
};

export const buildConfirmationEntry = (
  state: RecordState,
  accounts: readonly Account[],
): ConfirmationEntry => {
  if (state.splitActive && state.direction === "out") {
    return buildSplitConfirmation(state, accounts);
  }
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
