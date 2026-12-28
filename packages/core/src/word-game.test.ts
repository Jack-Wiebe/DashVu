import { describe, expect, it } from "vitest";

import {
  computeStreak,
  dailyWord,
  evaluateGuess,
  hardModeViolation,
  isKnownWord,
  isWordLengthValid,
  shareGrid,
  WORD_ANSWERS,
  WORD_VALID,
  type GuessRow,
} from "./word-game";

describe("word lists", () => {
  it("contains only unique five-letter lowercase words", () => {
    for (const word of WORD_ANSWERS) {
      expect(word).toMatch(/^[a-z]{5}$/);
    }
    expect(new Set(WORD_ANSWERS).size).toBe(WORD_ANSWERS.length);
    expect(WORD_ANSWERS.length).toBeGreaterThan(500);
  });

  it("valid guesses include every answer and are all five letters", () => {
    for (const word of WORD_ANSWERS) {
      expect(WORD_VALID.has(word)).toBe(true);
    }
    for (const word of WORD_VALID) {
      expect(word).toMatch(/^[a-z]{5}$/);
    }
  });
});

describe("isWordLengthValid / isKnownWord", () => {
  it("accepts five lowercase letters only", () => {
    expect(isWordLengthValid("crane")).toBe(true);
    expect(isWordLengthValid("Crane")).toBe(false);
    expect(isWordLengthValid("craze1")).toBe(false);
    expect(isWordLengthValid("four")).toBe(false);
  });

  it("checks the valid-guess dictionary case-insensitively", () => {
    expect(isKnownWord("CRANE")).toBe(true);
    expect(isKnownWord("zzzzz")).toBe(false);
  });
});

describe("evaluateGuess", () => {
  it("marks an exact match fully correct", () => {
    expect(evaluateGuess("crane", "crane")).toEqual(Array(5).fill("correct"));
  });

  it("marks everything absent", () => {
    expect(evaluateGuess("mixer", "candy")).toEqual(Array(5).fill("absent"));
  });

  it("handles duplicate letters correctly", () => {
    // eerie vs speed: both e's are present, but only two are available.
    expect(evaluateGuess("eerie", "speed")).toEqual([
      "present",
      "present",
      "absent",
      "absent",
      "absent",
    ]);

    // abbey: a b b e y vs babes: b a b e s — two presents, two correct.
    expect(evaluateGuess("babes", "abbey")).toEqual([
      "present",
      "present",
      "correct",
      "correct",
      "absent",
    ]);
  });
});

const row = (guess: string, states: GuessRow["states"]): GuessRow => ({ guess, states });

describe("hardModeViolation", () => {
  it("rejects moving a correct letter", () => {
    const rows = [row("crane", ["correct", "absent", "absent", "absent", "absent"])];

    expect(hardModeViolation(rows, "track")).toContain("must stay in position 1");
    expect(hardModeViolation(rows, "crank")).toBeNull();
  });

  it("rejects dropping a present letter", () => {
    const rows = [row("crane", ["absent", "present", "absent", "absent", "absent"])];

    expect(hardModeViolation(rows, "spike")).toContain("must contain R");
    expect(hardModeViolation(rows, "brave")).toBeNull();
  });

  it("allows anything when no constraints exist", () => {
    expect(hardModeViolation([], "crane")).toBeNull();
  });
});

describe("shareGrid", () => {
  it("renders a copyable emoji grid", () => {
    const rows = [
      row("crane", ["absent", "present", "correct", "absent", "absent"]),
      row("crate", Array(5).fill("correct")),
    ];

    expect(shareGrid(rows)).toBe("⬛🟨🟩⬛⬛\n🟩🟩🟩🟩🟩");
  });
});

describe("dailyWord", () => {
  it("is deterministic for a date key", () => {
    expect(dailyWord("2026-12-11")).toBe(dailyWord("2026-12-11"));
    expect(WORD_ANSWERS).toContain(dailyWord("2026-12-11"));
  });
});

describe("computeStreak", () => {
  it("counts consecutive solved days ending today", () => {
    expect(computeStreak(["2026-12-09", "2026-12-10", "2026-12-11"], "2026-12-11")).toEqual({
      current: 3,
      best: 3,
    });
  });

  it("breaks the current streak on a missed day", () => {
    expect(computeStreak(["2026-12-08", "2026-12-09", "2026-12-11"], "2026-12-11")).toEqual({
      current: 1,
      best: 2,
    });
  });

  it("reports zero current when today is unsolved but keeps the best", () => {
    expect(computeStreak(["2026-12-09", "2026-12-10"], "2026-12-11")).toEqual({
      current: 0,
      best: 2,
    });
  });

  it("ignores duplicates and malformed keys", () => {
    expect(
      computeStreak(["2026-12-11", "2026-12-11", "not-a-date", "2026-12-10"], "2026-12-11")
    ).toEqual({ current: 2, best: 2 });
  });
});
