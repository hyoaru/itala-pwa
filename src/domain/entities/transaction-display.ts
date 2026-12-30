import type {
  AccountType,
  TransactionDisplayKind,
} from "@/domain/value-objects";
import type { AccountDisplayMetadata } from "./account-display-metadata";
import type {
  TransactionDisplaySummary,
  TransactionPosting,
} from "./transaction";

const toMinor = (value: string): bigint => {
  const trimmed = value.trim();
  const negative = trimmed.startsWith("-");
  const digits = trimmed.replace(/^[+-]/, "");
  const [whole = "0", fraction = ""] = digits.split(".");
  const minor = BigInt(`${whole || "0"}${fraction.padEnd(2, "0").slice(0, 2)}`);
  return negative ? -minor : minor;
};

const fromMinor = (value: bigint): string => {
  const negative = value < 0n;
  const digits = (negative ? -value : value).toString().padStart(3, "0");
  return `${negative ? "-" : ""}${digits.slice(0, -2)}.${digits.slice(-2)}`;
};

interface Leg {
  accountId: string;
  minor: bigint;
  account?: AccountDisplayMetadata;
}

const largestAbsolute = (legs: readonly Leg[]): Leg => {
  let best = legs[0];
  let bestAbs = best.minor < 0n ? -best.minor : best.minor;
  for (const leg of legs.slice(1)) {
    const abs = leg.minor < 0n ? -leg.minor : leg.minor;
    if (
      abs > bestAbs ||
      (abs === bestAbs && leg.minor < 0n && best.minor >= 0n)
    ) {
      best = leg;
      bestAbs = abs;
    }
  }
  return best;
};

export const deriveTransactionDisplay = (
  postings: readonly TransactionPosting[],
  accountTypeById: ReadonlyMap<string, AccountType> = new Map(),
): TransactionDisplaySummary => {
  const netByAccount = new Map<string, Leg>();
  for (const posting of postings) {
    const existing = netByAccount.get(posting.accountId);
    const minor = toMinor(posting.amount);
    if (existing) {
      existing.minor += minor;
      if (!existing.account && posting.account) {
        existing.account = posting.account;
      }
    } else {
      netByAccount.set(posting.accountId, {
        accountId: posting.accountId,
        minor,
        account: posting.account,
      });
    }
  }

  const legs = [...netByAccount.values()].sort((left, right) =>
    left.accountId.localeCompare(right.accountId),
  );
  const accountCount = legs.length;
  const balanceSheetLegs = legs.filter((leg) => {
    const type = leg.account?.type ?? accountTypeById.get(leg.accountId);
    return type === "asset" || type === "liability";
  });
  const baseLegs = balanceSheetLegs.length > 0 ? balanceSheetLegs : legs;
  const sum = baseLegs.reduce((total, leg) => total + leg.minor, 0n);
  const selected = largestAbsolute(baseLegs);

  let kind: TransactionDisplayKind;
  let displayAmount: string;
  if (balanceSheetLegs.length > 0 && sum !== 0n) {
    kind = accountCount > 2 ? "split" : sum < 0n ? "expense" : "income";
    displayAmount = fromMinor(sum);
  } else {
    kind = accountCount > 2 ? "split" : "transfer";
    displayAmount = fromMinor(
      selected.minor < 0n ? -selected.minor : selected.minor,
    );
  }

  return {
    displayAmount,
    displayAccountId: selected.accountId,
    displayKind: kind,
    displayAccountCount: accountCount,
    displayAccount: selected.account,
  };
};
