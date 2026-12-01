import { describe, expect, it } from "vitest";
import { formatMinor, signedMinor, toMinor, toPlain } from "./money";

describe("money minor units", () => {
  it("parses decimal strings exactly", () => {
    expect(toMinor("1250")).toBe(125000n);
    expect(toMinor("1250.00")).toBe(125000n);
    expect(toMinor("0.1")).toBe(10n);
    expect(toMinor("19.99")).toBe(1999n);
  });

  it("applies direction signs", () => {
    expect(signedMinor("out", "1250.00")).toBe(-125000n);
    expect(signedMinor("in", "1250.00")).toBe(125000n);
  });

  it("sums splits to exactly zero", () => {
    const total =
      signedMinor("out", "850.00") +
      signedMinor("in", "600.00") +
      signedMinor("in", "250.00");
    expect(total).toBe(0n);
  });

  it("formats signed minor values", () => {
    expect(formatMinor(0n)).toBe("₱0.00");
    expect(formatMinor(-125000n)).toBe("-₱1250.00");
    expect(formatMinor(800000n)).toBe("₱8000.00");
  });

  it("formats plain decimal strings", () => {
    expect(toPlain(125000n)).toBe("1250.00");
    expect(toPlain(10n)).toBe("0.10");
  });
});
