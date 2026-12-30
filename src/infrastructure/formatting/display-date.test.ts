import { afterEach, describe, expect, it } from "vitest";
import {
  formatLongDate,
  formatMonthLabel,
  formatMonthName,
  formatShortDate,
} from "./display-date";

const originalTimeZone = process.env.TZ;

const setTimeZone = (timeZone: string | undefined) => {
  if (timeZone === undefined) {
    delete process.env.TZ;
  } else {
    process.env.TZ = timeZone;
  }
};

afterEach(() => {
  setTimeZone(originalTimeZone);
});

describe("display date formatting", () => {
  it("uses the local calendar day for an early-morning Asia/Manila entry", () => {
    setTimeZone("Asia/Manila");
    const occurredAt = new Date("2026-11-19T23:41:00.000Z");

    expect(formatShortDate(occurredAt)).toBe("Nov 20");
    expect(formatLongDate(occurredAt)).toBe("November 20");
    expect(formatMonthLabel(occurredAt)).toBe("November 2026");
    expect(formatMonthName(occurredAt)).toBe("November");
  });

  it("crosses the local month boundary with the local date", () => {
    setTimeZone("Asia/Manila");
    const occurredAt = new Date("2026-11-30T23:41:00.000Z");

    expect(formatShortDate(occurredAt)).toBe("Dec 1");
    expect(formatMonthLabel(occurredAt)).toBe("December 2026");
  });

  it("keeps UTC calendar dates when the runtime timezone is UTC", () => {
    setTimeZone("UTC");
    const occurredAt = new Date("2026-11-19T23:41:00.000Z");

    expect(formatShortDate(occurredAt)).toBe("Nov 19");
    expect(formatLongDate(occurredAt)).toBe("November 19");
    expect(formatMonthLabel(occurredAt)).toBe("November 2026");
  });

  it("keeps existing seeded dates on their calendar day", () => {
    setTimeZone("Asia/Manila");

    expect(formatShortDate(new Date("2026-11-20T00:00:00.000Z"))).toBe(
      "Nov 20",
    );
    expect(formatLongDate(new Date("2026-11-22T00:00:00.000Z"))).toBe(
      "November 22",
    );
  });
});
