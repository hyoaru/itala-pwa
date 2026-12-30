import type {
  TransactionDisplayKind,
  TransactionType,
} from "@/domain/value-objects";
import type { AccountDisplayMetadata } from "./account-display-metadata";

export interface TransactionDisplaySummary {
  displayAmount: string;
  displayAccountId: string;
  displayKind: TransactionDisplayKind;
  displayAccountCount: number;
  displayAccount?: AccountDisplayMetadata;
}

export interface TransactionPosting {
  accountId: string;
  amount: string;
  account?: AccountDisplayMetadata;
}

interface TransactionProps {
  id: string;
  amount: string;
  type: TransactionType;
  accountId: string;
  categoryId: string;
  description: string;
  occurredAt: Date;
  createdAt: Date;
  updatedAt: Date;
  display?: TransactionDisplaySummary;
  postings?: readonly TransactionPosting[];
  reversedAt?: Date;
  reversedByTransactionId?: string;
  reversedByOccurredAt?: Date;
  reversesTransactionId?: string;
  reversesOccurredAt?: Date;
}

export class Transaction {
  public readonly id: string;
  public readonly amount: string;
  public readonly type: TransactionType;
  public readonly accountId: string;
  public readonly categoryId: string;
  public readonly description: string;
  public readonly occurredAt: Date;
  public readonly createdAt: Date;
  public readonly updatedAt: Date;
  public readonly display?: TransactionDisplaySummary;
  public readonly postings?: readonly TransactionPosting[];
  public readonly reversedAt?: Date;
  public readonly reversedByTransactionId?: string;
  public readonly reversedByOccurredAt?: Date;
  public readonly reversesTransactionId?: string;
  public readonly reversesOccurredAt?: Date;

  public constructor(props: TransactionProps) {
    this.id = props.id;
    this.amount = props.amount;
    this.type = props.type;
    this.accountId = props.accountId;
    this.categoryId = props.categoryId;
    this.description = props.description;
    this.occurredAt = props.occurredAt;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
    this.display = props.display;
    this.postings = props.postings;
    this.reversedAt = props.reversedAt;
    this.reversedByTransactionId = props.reversedByTransactionId;
    this.reversedByOccurredAt = props.reversedByOccurredAt;
    this.reversesTransactionId = props.reversesTransactionId;
    this.reversesOccurredAt = props.reversesOccurredAt;
  }
}
