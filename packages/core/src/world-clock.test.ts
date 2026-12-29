import { describe, expect, it } from "vitest";

import {
  WORLD_CITIES,
  cityLabel,
  clockBandForHour,
  filterWorldCities,
  formatWorldClockTime,
  hoursInTimeZone,
  worldClockBand,
} from "./world-clock";

describe("world clock helpers", () => {
  const date = new Date("2026-12-30T15:04:00Z");

  it("formats time and band per timezone", () => {
    expect(formatWorldClockTime(date, "UTC", true)).toBe("03:04 PM");
    expect(formatWorldClockTime(date, "UTC", false)).toBe("15:04");
    expect(hoursInTimeZone(date, "UTC")).toBe(15);
    expect(worldClockBand(date, "UTC")).toBe("day");
    expect(clockBandForHour(2)).toBe("night");
    expect(clockBandForHour(12)).toBe("day");
    expect(clockBandForHour(18)).toBe("night");
  });

  it("filters cities and excludes selected timezones", () => {
    expect(WORLD_CITIES.length).toBeGreaterThanOrEqual(40);
    expect(filterWorldCities("tok").map((city) => city.id)).toEqual(["tokyo"]);
    expect(
      filterWorldCities("", new Set(["Europe/London"])).some(
        (city) => city.timeZone === "Europe/London"
      )
    ).toBe(false);
    expect(cityLabel("America/New_York").city).toBe("New York");
    expect(cityLabel("Custom/Test_Zone").city).toBe("Test Zone");
  });
});
