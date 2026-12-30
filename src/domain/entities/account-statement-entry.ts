import type { AccountDisplayMetadata } from "./account-display-metadata";

interface AccountStatementEntryProps {
  id: string;
  transactionId: string;
  accountId: string;
  amount: string;
  description: string;
  occurredAt: Date;
  account?: AccountDisplayMetadata;
}

export class AccountStatementEntry {
  public readonly id: string;
  public readonly transactionId: string;
  public readonly accountId: string;
  public readonly amount: string;
  public readonly description: string;
  public readonly occurredAt: Date;
  public readonly account?: AccountDisplayMetadata;

  public constructor(props: AccountStatementEntryProps) {
    this.id = props.id;
    this.transactionId = props.transactionId;
    this.accountId = props.accountId;
    this.amount = props.amount;
    this.description = props.description;
    this.occurredAt = props.occurredAt;
    this.account = props.account;
  }
}
