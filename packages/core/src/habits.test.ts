import { describe, expect, it } from "vitest";

import {
  buildHabitHeatmap,
  currentWeekCount,
  dailyBestStreak,
  dailyHabitStreak,
  habitBestStreak,
  habitCompletionRate,
  HABIT_COLOR_PALETTE,
  heatmapMonthLabels,
  heatmapWeeksForWidth,
  resolveHabitColor,
  selectVisibleHabitIds,
  weekStartKey,
  weekdayIndex,
  weeklyBestStreak,
  weeklyHabitStreak,
} from "./habits";

describe("habit date helpers", () => {
  it("aligns weeks Monday–Sunday", () => {
    // 2026-12-28 is a Monday.
    expect(weekdayIndex("2026-12-28")).toBe(0);
    expect(weekdayIndex("2027-01-03")).toBe(6);
    expect(weekStartKey("2027-01-02")).toBe("2026-12-28");
  });

  it("clamps heatmap width to 10–26 weeks and builds full weeks", () => {
    expect(heatmapWeeksForWidth(50)).toBe(10);
    expect(heatmapWeeksForWidth(1000)).toBe(26);
    expect(heatmapWeeksForWidth(200)).toBe(14);

    const weeks = buildHabitHeatmap("2026-12-30", 10, new Set(["2026-12-30"]));
    expect(weeks).toHaveLength(10);
    expect(weeks[0].days).toHaveLength(7);
    expect(weeks[0].weekStart).toBe("2026-10-26");
    const today = weeks[9].days[2];
    expect(today).toEqual({
      date: "2026-12-30",
      checked: true,
      today: true,
      future: false,
    });
    expect(weeks[9].days[3].future).toBe(true);
  });
});

describe("habit streaks", () => {
  it("counts consecutive days with today-in-progress grace", () => {
    expect(dailyHabitStreak(new Set(), "2026-12-30")).toBe(0);
    expect(dailyHabitStreak(new Set(["2026-12-29", "2026-12-28"]), "2026-12-30")).toBe(2);
    expect(
      dailyHabitStreak(new Set(["2026-12-30", "2026-12-29", "2026-12-28"]), "2026-12-30")
    ).toBe(3);
    expect(dailyHabitStreak(new Set(["2026-12-30", "2026-12-28"]), "2026-12-30")).toBe(1);
  });

  it("counts weekly streaks with in-progress grace", () => {
    const today = "2026-12-30";
    const target = 2;
    const checked = new Set([
      // current week (Dec 28–Jan 3): only 1 so far → doesn't add, doesn't break
      "2026-12-29",
      // previous week: 2
      "2026-12-22",
      "2026-12-24",
      // week before: 3
      "2026-12-15",
      "2026-12-16",
      "2026-12-17",
      // older week missed
      "2026-12-08",
    ]);
    expect(currentWeekCount(checked, today)).toBe(1);
    expect(weeklyHabitStreak(checked, today, target)).toBe(2);
    expect(weeklyHabitStreak(new Set([...checked, "2026-12-31"]), today, target)).toBe(3);
  });

  it("selects visible habits sensibly", () => {
    expect(selectVisibleHabitIds(undefined, ["a", "b"])).toEqual(["a", "b"]);
    expect(selectVisibleHabitIds(["b", "gone"], ["a", "b"])).toEqual(["b"]);
  });

  it("computes best streaks, completion rate, colors and month labels", () => {
    expect(dailyBestStreak(new Set(["2026-12-28", "2026-12-29", "2026-12-31"]))).toBe(2);
    expect(
      weeklyBestStreak(new Set(["2026-12-15", "2026-12-16", "2026-12-01", "2026-11-24"]), 1)
    ).toBe(2);
    expect(habitBestStreak(new Set(["2026-12-30"]), "daily")).toBe(1);
    expect(habitCompletionRate(new Set(["2026-12-30"]), "2026-12-30", 10)).toBe(10);
    expect(habitCompletionRate(new Set(["2026-12-29", "2026-12-30"]), "2026-12-30", 28, 2)).toBe(
      25
    );
    expect(HABIT_COLOR_PALETTE).toContain(resolveHabitColor("habit-1"));
    expect(resolveHabitColor("habit-1", "#123abc")).toBe("#123abc");
    expect(resolveHabitColor("habit-1", "bad")).toBe(resolveHabitColor("habit-1"));

    const weeks = buildHabitHeatmap("2026-12-30", 10, new Set());
    const labels = heatmapMonthLabels(weeks);
    expect(labels[0].weekIndex).toBe(0);
    expect(labels.some((label) => label.label === "Dec")).toBe(true);
  });
});
