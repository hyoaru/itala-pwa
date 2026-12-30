import type { AccountType } from "@/domain/value-objects";

interface AccountBalanceProps {
  id: string;
  name: string;
  balance: string;
  type?: AccountType;
  icon?: string;
}

export class AccountBalance {
  public readonly id: string;
  public readonly name: string;
  public readonly balance: string;
  public readonly type?: AccountType;
  public readonly icon?: string;

  public constructor(props: AccountBalanceProps) {
    this.id = props.id;
    this.name = props.name;
    this.balance = props.balance;
    this.type = props.type;
    this.icon = props.icon;
  }
}
