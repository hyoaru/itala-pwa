import type { TransactionDisplaySummary } from "@/domain/entities";

// Local guide-17 fixture for the Reversed filter. Backend ticket 09 settles the
// reversed read contract; replace this fixture behind the browse seam when it lands.
export interface ReversedActivityRowFixture {
  id: string;
  transactionId: string;
  description: string;
  occurredAt: Date;
  display: TransactionDisplaySummary;
}

export interface ReversedActivityPairFixture {
  original: ReversedActivityRowFixture;
  reversal: ReversedActivityRowFixture;
}

const at = (iso: string): Date => new Date(iso);

export const mockReversedActivityPairs = (): ReversedActivityPairFixture[] => [
  {
    original: {
      id: "mock-reversed-groceries",
      transactionId: "mock-reversed-groceries",
      description: "Weekly groceries",
      occurredAt: at("2026-11-20T00:00:00Z"),
      display: {
        displayAmount: "-1250.00",
        displayAccountId: "mock-cash",
        displayKind: "expense",
        displayAccountCount: 2,
      },
    },
    reversal: {
      id: "mock-reversed-groceries-reversal",
      transactionId: "mock-reversed-groceries-reversal",
      description: "Weekly groceries",
      occurredAt: at("2026-11-22T00:00:00Z"),
      display: {
        displayAmount: "1250.00",
        displayAccountId: "mock-cash",
        displayKind: "income",
        displayAccountCount: 2,
      },
    },
  },
];
