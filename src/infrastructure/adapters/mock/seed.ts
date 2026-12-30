import { Account, Category, Transaction } from "@/domain/entities";
import { TransactionType } from "@/domain/value-objects";

const at = (iso: string): Date => new Date(iso);

export const mockAccounts = (): Account[] => [
  new Account({
    id: "mock-cash",
    name: "Cash",
    balance: "6500",
    type: "asset",
    icon: "cash",
    createdAt: at("2026-11-01T00:00:00Z"),
    updatedAt: at("2026-11-20T00:00:00Z"),
  }),
  new Account({
    id: "mock-groceries",
    name: "Groceries",
    balance: "1250",
    type: "expense",
    icon: "basket",
    createdAt: at("2026-11-01T00:00:00Z"),
    updatedAt: at("2026-11-20T00:00:00Z"),
  }),
  new Account({
    id: "mock-transport",
    name: "Transport",
    balance: "250",
    type: "expense",
    icon: "bus",
    createdAt: at("2026-11-01T00:00:00Z"),
    updatedAt: at("2026-11-15T00:00:00Z"),
  }),
  new Account({
    id: "mock-salary",
    name: "Salary",
    balance: "8000",
    type: "income",
    icon: "briefcase",
    createdAt: at("2026-11-01T00:00:00Z"),
    updatedAt: at("2026-11-18T00:00:00Z"),
  }),
];

export const mockCategories = (): Category[] => [
  new Category({
    id: "mock-cat-salary",
    name: "Salary",
    transactionType: TransactionType.Income,
    createdAt: at("2026-11-01T00:00:00Z"),
    updatedAt: at("2026-11-01T00:00:00Z"),
  }),
  new Category({
    id: "mock-cat-groceries",
    name: "Groceries",
    transactionType: TransactionType.Expense,
    createdAt: at("2026-11-01T00:00:00Z"),
    updatedAt: at("2026-11-01T00:00:00Z"),
  }),
  new Category({
    id: "mock-cat-transport",
    name: "Transport",
    transactionType: TransactionType.Expense,
    createdAt: at("2026-11-01T00:00:00Z"),
    updatedAt: at("2026-11-01T00:00:00Z"),
  }),
];

export const mockTransactions = (): Transaction[] => [
  new Transaction({
    id: "mock-txn-payday",
    amount: "8000",
    type: TransactionType.Income,
    accountId: "mock-salary",
    categoryId: "mock-cat-salary",
    description: "Payday",
    occurredAt: at("2026-11-18T00:00:00Z"),
    createdAt: at("2026-11-18T00:00:00Z"),
    updatedAt: at("2026-11-18T00:00:00Z"),
    display: {
      displayAmount: "8000.00",
      displayAccountId: "mock-salary",
      displayKind: "income",
      displayAccountCount: 2,
    },
    postings: [
      { accountId: "mock-salary", amount: "-8000.00" },
      { accountId: "mock-cash", amount: "8000.00" },
    ],
  }),
  new Transaction({
    id: "mock-txn-groceries",
    amount: "1250",
    type: TransactionType.Expense,
    accountId: "mock-cash",
    categoryId: "mock-cat-groceries",
    description: "Weekly groceries",
    occurredAt: at("2026-11-20T00:00:00Z"),
    createdAt: at("2026-11-20T00:00:00Z"),
    updatedAt: at("2026-11-20T00:00:00Z"),
    display: {
      displayAmount: "-1250.00",
      displayAccountId: "mock-cash",
      displayKind: "expense",
      displayAccountCount: 2,
    },
    postings: [
      { accountId: "mock-cash", amount: "-1250.00" },
      { accountId: "mock-groceries", amount: "1250.00" },
    ],
  }),
  new Transaction({
    id: "mock-txn-bus",
    amount: "250",
    type: TransactionType.Expense,
    accountId: "mock-cash",
    categoryId: "mock-cat-transport",
    description: "Bus fare",
    occurredAt: at("2026-11-15T00:00:00Z"),
    createdAt: at("2026-11-15T00:00:00Z"),
    updatedAt: at("2026-11-15T00:00:00Z"),
    display: {
      displayAmount: "-250.00",
      displayAccountId: "mock-cash",
      displayKind: "expense",
      displayAccountCount: 2,
    },
    postings: [
      { accountId: "mock-cash", amount: "-250.00" },
      { accountId: "mock-transport", amount: "250.00" },
    ],
  }),
  new Transaction({
    id: "mock-txn-split",
    amount: "850",
    type: TransactionType.Expense,
    accountId: "mock-cash",
    categoryId: "",
    description: "Split",
    occurredAt: at("2026-11-12T00:00:00Z"),
    createdAt: at("2026-11-12T00:00:00Z"),
    updatedAt: at("2026-11-12T00:00:00Z"),
    display: {
      displayAmount: "-850.00",
      displayAccountId: "mock-cash",
      displayKind: "split",
      displayAccountCount: 3,
    },
    postings: [
      { accountId: "mock-cash", amount: "-850.00" },
      { accountId: "mock-groceries", amount: "600.00" },
      { accountId: "mock-transport", amount: "250.00" },
    ],
  }),
];

// Guide-18/19 reversed pair. Backend ticket 09 owns the read projection and
// back-links; these fixtures keep both Detail states and two-way links local.
export const mockReversedTransactions = (): Transaction[] => [
  new Transaction({
    id: "mock-reversed-groceries",
    amount: "-1250.00",
    type: TransactionType.Expense,
    accountId: "mock-cash",
    categoryId: "mock-cat-groceries",
    description: "Weekly groceries",
    occurredAt: at("2026-11-20T00:00:00Z"),
    createdAt: at("2026-11-20T00:00:00Z"),
    updatedAt: at("2026-11-22T00:00:00Z"),
    display: {
      displayAmount: "-1250.00",
      displayAccountId: "mock-cash",
      displayKind: "expense",
      displayAccountCount: 2,
    },
    postings: [
      { accountId: "mock-cash", amount: "-1250.00" },
      { accountId: "mock-groceries", amount: "1250.00" },
    ],
    reversedAt: at("2026-11-22T00:00:00Z"),
    reversedByTransactionId: "mock-reversed-groceries-reversal",
    reversedByOccurredAt: at("2026-11-22T00:00:00Z"),
  }),
  new Transaction({
    id: "mock-reversed-groceries-reversal",
    amount: "1250.00",
    type: TransactionType.Income,
    accountId: "mock-cash",
    categoryId: "mock-cat-groceries",
    description: "Weekly groceries",
    occurredAt: at("2026-11-22T00:00:00Z"),
    createdAt: at("2026-11-22T00:00:00Z"),
    updatedAt: at("2026-11-22T00:00:00Z"),
    display: {
      displayAmount: "1250.00",
      displayAccountId: "mock-cash",
      displayKind: "income",
      displayAccountCount: 2,
    },
    postings: [
      { accountId: "mock-cash", amount: "1250.00" },
      { accountId: "mock-groceries", amount: "-1250.00" },
    ],
    reversesTransactionId: "mock-reversed-groceries",
    reversesOccurredAt: at("2026-11-20T00:00:00Z"),
  }),
];
