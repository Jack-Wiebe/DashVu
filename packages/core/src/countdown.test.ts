import { describe, expect, it } from "vitest";

import { daysUntilDateKey, formatCountdown, validCountdownDateKey } from "./countdown";

describe("countdown helpers", () => {
  it("computes days difference and labels", () => {
    expect(daysUntilDateKey("2027-01-01", "2026-12-30")).toBe(2);
    expect(daysUntilDateKey("2026-12-30", "2026-12-30")).toBe(0);
    expect(daysUntilDateKey("2026-12-29", "2026-12-30")).toBe(-1);
    expect(formatCountdown("2027-01-01", "2026-12-30")).toBe("2 days left");
    expect(formatCountdown("2026-12-31", "2026-12-30")).toBe("1 day left");
    expect(formatCountdown("2026-12-30", "2026-12-30")).toBe("Today");
    expect(formatCountdown("2026-12-28", "2026-12-30")).toBe("2 days ago");
    expect(formatCountdown("nope", "2026-12-30")).toBe("Invalid date");
  });

  it("validates date keys", () => {
    expect(validCountdownDateKey("2027-01-01")).toBe(true);
    expect(validCountdownDateKey("2027-02-30")).toBe(true);
    expect(validCountdownDateKey("soon")).toBe(false);
  });
});
