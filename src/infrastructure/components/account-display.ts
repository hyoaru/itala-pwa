import type { Account, AccountDisplayMetadata } from "@/domain/entities";
import {
  accountIconKeyFor,
  accountTypeFor,
  resolveAccountIconKey,
  type AccountIconKey,
  type AccountType,
} from "./ui/account-icon-key";

export const DELETED_ACCOUNT_NAME = "Deleted account";

export interface ResolvedDisplayAccount {
  name: string;
  type?: AccountType;
  icon: AccountIconKey;
}

export const resolveAccountType = (account: {
  name: string;
  type?: AccountType;
}): AccountType => account.type ?? accountTypeFor(account.name);

export const resolveDisplayAccount = (
  account: Pick<Account, "name" | "type" | "icon"> | undefined,
  metadata?: AccountDisplayMetadata,
): ResolvedDisplayAccount => {
  if (metadata && metadata.name.trim().length > 0) {
    return {
      name: metadata.name,
      type: metadata.type,
      icon: resolveAccountIconKey(metadata.type, metadata.icon),
    };
  }
  if (!account || account.name.trim().length === 0) {
    return {
      name: DELETED_ACCOUNT_NAME,
      icon: resolveAccountIconKey("asset"),
    };
  }
  const type = resolveAccountType(account);
  if (account.icon !== undefined) {
    return {
      name: account.name,
      type,
      icon: resolveAccountIconKey(type, account.icon),
    };
  }
  if (account.type) {
    return {
      name: account.name,
      type,
      icon: resolveAccountIconKey(type),
    };
  }
  return {
    name: account.name,
    type,
    icon: accountIconKeyFor(account.name, type),
  };
};
