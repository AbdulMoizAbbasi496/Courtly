import { describe, expect, it } from "vitest";
import { addDays, formatPrice, karachiDayRange, parseDateParam, rupeesToPaisa, todayInKarachi } from "@/lib/format";

describe("money", () => {
  it("formats paisa as rupees", () => {
    expect(formatPrice(480000)).toBe("Rs 4,800");
    expect(formatPrice(150)).toBe("Rs 1.5");
  });
  it("parses rupee input to paisa and rejects junk", () => {
    expect(rupeesToPaisa("4500")).toBe(450000);
    expect(rupeesToPaisa(" 100 ")).toBe(10000);
    expect(rupeesToPaisa("-5")).toBeNull();
    expect(rupeesToPaisa("1e5")).toBeNull();
    expect(rupeesToPaisa("")).toBeNull();
  });
});

describe("Karachi dates", () => {
  it("uses UTC+5 for 'today'", () => {
    expect(todayInKarachi(new Date("2026-12-17T18:59:00Z"))).toBe("2026-12-17");
    expect(todayInKarachi(new Date("2026-12-17T19:00:00Z"))).toBe("2026-12-18");
  });
  it("gives the UTC range of a Karachi day", () => {
    const { start, end } = karachiDayRange("2026-12-17");
    expect(start.toISOString()).toBe("2026-12-16T19:00:00.000Z");
    expect(end.toISOString()).toBe("2026-12-17T19:00:00.000Z");
  });
  it("validates YYYY-MM-DD", () => {
    expect(parseDateParam("2026-02-28")).toBe("2026-02-28");
    expect(parseDateParam("2026-02-30")).toBeNull();
    expect(parseDateParam("17-12-2026")).toBeNull();
  });
  it("adds days across month ends", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});
