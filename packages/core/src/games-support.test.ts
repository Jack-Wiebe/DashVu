import { describe, expect, it } from "vitest";

import { dailyIndexFromKey, dayNumber, seededShuffle } from "./daily-seed";
import { decodeTriviaText, scoreTrivia, TRIVIA_CATEGORIES } from "./trivia";

describe("daily-seed", () => {
  it("maps keys to bounded deterministic indices", () => {
    for (const key of ["2026-12-11", "word-game:2026-12-11", "nonogram:2026-01-01"]) {
      const first = dailyIndexFromKey(key, 8);
      expect(first).toBe(dailyIndexFromKey(key, 8));
      expect(first).toBeGreaterThanOrEqual(0);
      expect(first).toBeLessThan(8);
    }
    expect(dailyIndexFromKey("anything", 0)).toBe(0);
  });

  it("parses YYYY-MM-DD keys into day numbers", () => {
    expect(dayNumber("2026-12-11")).toBe(dayNumber("2026-12-11"));
    expect((dayNumber("2026-12-11") ?? 0) - (dayNumber("2026-12-10") ?? 0)).toBe(1);
    expect(dayNumber("not-a-date")).toBeNull();
  });

  it("shuffles deterministically without losing items", () => {
    const items = ["a", "b", "c", "d", "e"];
    const first = seededShuffle(items, "seed");
    const second = seededShuffle(items, "seed");

    expect(first).toEqual(second);
    expect([...first].sort()).toEqual([...items].sort());
  });
});

describe("trivia", () => {
  it("scores answers against the key", () => {
    expect(scoreTrivia([0, 1, null, 3], [0, 2, 1, 3])).toBe(2);
    expect(scoreTrivia([], [])).toBe(0);
  });

  it("decodes HTML entities and strips tags", () => {
    expect(decodeTriviaText("Who&#039;s &quot;best&quot;?")).toBe('Who\'s "best"?');
    expect(decodeTriviaText("A &amp; B")).toBe("A & B");
    expect(decodeTriviaText("<b>bold</b> text")).toBe("bold text");
  });

  it("has unique category ids", () => {
    const ids = TRIVIA_CATEGORIES.map((category) => category.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
