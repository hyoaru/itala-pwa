import { describe, expect, it } from "vitest";
import {
  AccountAlreadyExistsError,
  AccountNotFoundError,
  AccountRepositoryError,
  AccountValidationError,
} from "@/application/ports/account-repository";
import { Account } from "@/domain/entities";
import {
  ACCOUNT_TYPE_OPTIONS,
  buildCreateAccountRequest,
  buildUpdateAccountRequest,
  defaultAccountIconForType,
  describeAccountDeleteError,
  describeAccountSaveError,
  toggleAccountIconSelection,
  validateAccountName,
} from "./account-form-view-model";
import {
  buildManageAccountView,
  formatAccountBalance,
  initialManageIcon,
} from "./manage-account-view-model";

describe("account form view model", () => {
  it("offers the four guide 07 type tiles with their plain-words hints", () => {
    expect(
      ACCOUNT_TYPE_OPTIONS.map((option) => ({
        type: option.type,
        label: option.label,
        hint: option.hint,
      })),
    ).toEqual([
      { type: "asset", label: "Asset", hint: "Cash, bank, wallet" },
      {
        type: "liability",
        label: "Liability",
        hint: "A card or loan you owe",
      },
      { type: "income", label: "Income", hint: "Salary, allowance" },
      { type: "expense", label: "Expense", hint: "Groceries, transport" },
    ]);
  });

  it("resolves the type default icon when no override is picked", () => {
    expect(defaultAccountIconForType("asset")).toBe("wallet");
    expect(defaultAccountIconForType("liability")).toBe("card");
    expect(defaultAccountIconForType("income")).toBe("briefcase");
    expect(defaultAccountIconForType("expense")).toBe("receipt");

    expect(
      buildCreateAccountRequest({
        name: "  Cash  ",
        type: "asset",
        icon: null,
      }),
    ).toEqual({ name: "Cash", type: "asset" });
    expect(
      buildCreateAccountRequest({
        name: "Bank",
        type: "asset",
        icon: "bank",
      }),
    ).toEqual({ name: "Bank", type: "asset", icon: "bank" });
  });

  it("selects an icon and clears it back to the type default on a second tap", () => {
    expect(toggleAccountIconSelection(null, "bank")).toBe("bank");
    expect(toggleAccountIconSelection("bank", "cash")).toBe("cash");
    expect(toggleAccountIconSelection("bank", "bank")).toBeNull();
  });

  it("builds update payloads for name, icon and clearing the override", () => {
    expect(
      buildUpdateAccountRequest({ id: "account-1", name: " Wallet " }),
    ).toEqual({ id: "account-1", name: "Wallet", icon: null });
    expect(
      buildUpdateAccountRequest({
        id: "account-1",
        name: "Cash",
        icon: "cash",
      }),
    ).toEqual({ id: "account-1", name: "Cash", icon: "cash" });
  });

  it("validates blank names in plain words", () => {
    expect(validateAccountName("   ")).toBe("Add a name for this account.");
    expect(validateAccountName(" Cash ")).toBeUndefined();
  });

  it("describes duplicate-name and validation errors in plain words", () => {
    expect(
      describeAccountSaveError(new AccountAlreadyExistsError("Cash")),
    ).toBe("An account with this name already exists.");
    expect(
      describeAccountSaveError(new AccountValidationError("invalid request")),
    ).toBe("Check the account details and try again.");
    expect(describeAccountSaveError(new AccountNotFoundError("a"))).toBe(
      "We couldn't find that account. It may have been removed.",
    );
    expect(describeAccountSaveError(new AccountRepositoryError("boom"))).toBe(
      "Couldn't save this account. Try again.",
    );
    expect(describeAccountDeleteError(new AccountNotFoundError("a"))).toBe(
      "We couldn't find that account. It may have already been removed.",
    );
    expect(describeAccountDeleteError(new AccountRepositoryError("boom"))).toBe(
      "Couldn't delete this account. Try again.",
    );
  });
});

describe("manage account view model", () => {
  const at = new Date("2026-11-01T00:00:00Z");

  it("builds the guide 15 eyebrow, balance and type", () => {
    const account = new Account({
      id: "mock-cash",
      name: "Cash",
      balance: "6500",
      type: "asset",
      icon: "cash",
      createdAt: at,
      updatedAt: at,
    });

    expect(buildManageAccountView(account)).toEqual({
      eyebrow: "Cash · Asset",
      balanceLabel: "₱6,500.00",
      typeLabel: "Asset",
    });
    expect(initialManageIcon(account)).toBe("cash");
  });

  it("falls back to the type default and no explicit picker override", () => {
    const account = new Account({
      id: "account-2",
      name: "Visa",
      balance: "-100",
      type: "liability",
      createdAt: at,
      updatedAt: at,
    });

    expect(buildManageAccountView(account)).toEqual({
      eyebrow: "Visa · Liability",
      balanceLabel: "−₱100.00",
      typeLabel: "Liability",
    });
    expect(initialManageIcon(account)).toBeNull();
    expect(formatAccountBalance("6500")).toBe("₱6,500.00");
  });

  it("reads current balance from dashboard data instead of the account endpoint balance", () => {
    const account = new Account({
      id: "mock-cash",
      name: "Cash",
      balance: "0",
      type: "asset",
      createdAt: at,
      updatedAt: at,
    });

    expect(buildManageAccountView(account, "-1250.00")).toEqual({
      eyebrow: "Cash · Asset",
      balanceLabel: "−₱1,250.00",
      typeLabel: "Asset",
    });
  });
});
