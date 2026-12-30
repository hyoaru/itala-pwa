import { describe, expect, it } from "vitest";
import { AccountBalance } from "@/domain/entities";
import { toAccountBalance } from "./mapper";

describe("dashboard repository http mapper", () => {
  it("maps dashboard items with live balances and display metadata", () => {
    const account = toAccountBalance({
      id: "cash-id",
      name: "Cash",
      type: "asset",
      icon: "bank",
      balance: "-1250.50",
    });

    expect(account).toBeInstanceOf(AccountBalance);
    expect(account).toMatchObject({
      id: "cash-id",
      name: "Cash",
      type: "asset",
      icon: "bank",
      balance: "-1250.50",
    });
  });

  it("preserves the exact balance string without zero fallback", () => {
    const account = toAccountBalance({
      id: "cash-id",
      name: "Cash",
      type: "asset",
      balance: "0",
    });
    expect(account.balance).toBe("0");
  });

  it("treats empty icon overrides as absent and ignores unknown types", () => {
    const account = toAccountBalance({
      id: "cash-id",
      name: "Cash",
      type: "nope",
      icon: "",
      balance: "10.00",
    });
    expect(account.type).toBeUndefined();
    expect(account.icon).toBeUndefined();
  });
});
