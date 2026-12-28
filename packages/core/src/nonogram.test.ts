import { describe, expect, it } from "vitest";

import {
  cluesForLine,
  countSolutions,
  dailyNonogram,
  emptyGrid,
  isNonogramSolved,
  NONOGRAM_DAILY_BANK,
  NONOGRAM_PRACTICE_BANK,
  NONOGRAM_SIZES,
  nonogramClues,
  nonogramDailyStats,
  parsePattern,
  practiceNonogram,
} from "./nonogram";

describe("cluesForLine", () => {
  it("counts runs of filled cells", () => {
    expect(cluesForLine([true, true, false, true, false, false])).toEqual([2, 1]);
    expect(cluesForLine([true, true, true, true, true, true])).toEqual([6]);
    expect(cluesForLine([false, false, false, false, false, false])).toEqual([]);
  });
});

describe("nonogramClues", () => {
  it("derives row and column clues from the solution", () => {
    const grid = parsePattern(["##....", "#.....", "......", "......", "......", "......"]);
    const clues = nonogramClues(grid);

    expect(clues.rows[0]).toEqual([2]);
    expect(clues.rows[1]).toEqual([1]);
    expect(clues.rows[2]).toEqual([]);
    expect(clues.cols[0]).toEqual([2]);
    expect(clues.cols[1]).toEqual([1]);
    expect(clues.cols).toHaveLength(6);
  });
});

describe("countSolutions", () => {
  it("returns 1 for a unique puzzle", () => {
    // 2×2: rows [2],[1]; cols [2],[1] → [[1,1],[1,0]] is the only solution.
    expect(countSolutions({ rows: [[2], [1]], cols: [[2], [1]] })).toBe(1);
  });

  it("counts ambiguous puzzles up to the limit", () => {
    // 2×2 single dots: both diagonals satisfy the clues.
    expect(countSolutions({ rows: [[1], [1]], cols: [[1], [1]] }, 10)).toBe(2);
    expect(countSolutions({ rows: [[1], [1]], cols: [[1], [1]] })).toBe(2);
  });

  it("returns 0 for an impossible clue set", () => {
    expect(countSolutions({ rows: [[2], [2]], cols: [[1], [1], [1]] })).toBe(0);
  });
});

describe("puzzle banks", () => {
  it("has non-empty pools for every size", () => {
    for (const size of NONOGRAM_SIZES) {
      expect(NONOGRAM_DAILY_BANK[size].length).toBeGreaterThan(0);
      expect(NONOGRAM_PRACTICE_BANK[size].length).toBeGreaterThan(0);
    }
  });

  it("contains only square grids matching their size", () => {
    for (const size of NONOGRAM_SIZES) {
      for (const grid of [...NONOGRAM_DAILY_BANK[size], ...NONOGRAM_PRACTICE_BANK[size]]) {
        expect(grid).toHaveLength(size);
        for (const row of grid) expect(row).toHaveLength(size);
      }
    }
  });

  it("every pool puzzle has exactly one solution and no empty lines", () => {
    for (const size of NONOGRAM_SIZES) {
      for (const grid of [...NONOGRAM_DAILY_BANK[size], ...NONOGRAM_PRACTICE_BANK[size]]) {
        const clues = nonogramClues(grid);
        expect(clues.rows.some((runs) => runs.length === 0)).toBe(false);
        expect(clues.cols.some((runs) => runs.length === 0)).toBe(false);
        expect(countSolutions(clues, 2)).toBe(1);
      }
    }
  });

  it("keeps daily and practice pools disjoint", () => {
    for (const size of NONOGRAM_SIZES) {
      const daily = new Set(NONOGRAM_DAILY_BANK[size].map((grid) => JSON.stringify(grid)));
      for (const grid of NONOGRAM_PRACTICE_BANK[size]) {
        expect(daily.has(JSON.stringify(grid))).toBe(false);
      }
    }
  });
});

describe("isNonogramSolved", () => {
  const solution = parsePattern(["##....", "##....", "......", "......", "......", "......"]);

  it("matches only identical grids", () => {
    expect(isNonogramSolved(solution, solution)).toBe(true);

    const wrong = emptyGrid(6);
    wrong[0][0] = true;
    expect(isNonogramSolved(wrong, solution)).toBe(false);
    expect(isNonogramSolved(emptyGrid(5), solution)).toBe(false);
  });
});

describe("dailyNonogram", () => {
  it("is deterministic per date and size and returns matching clues", () => {
    const a = dailyNonogram("2026-12-11", 6);
    const b = dailyNonogram("2026-12-11", 6);

    expect(a).toEqual(b);
    expect(a.size).toBe(6);
    expect(a.clues).toEqual(nonogramClues(a.solution));
    expect(NONOGRAM_DAILY_BANK[6]).toContainEqual(a.solution);
  });

  it("picks independent puzzles per size", () => {
    const five = dailyNonogram("2026-12-11", 5);
    const eight = dailyNonogram("2026-12-11", 8);

    expect(five.size).toBe(5);
    expect(five.solution).toHaveLength(5);
    expect(eight.size).toBe(8);
    expect(eight.solution).toHaveLength(8);
  });
});

describe("practiceNonogram", () => {
  it("is deterministic per seed and pulls from the practice pool", () => {
    const a = practiceNonogram(6, "seed-1");
    const b = practiceNonogram(6, "seed-1");

    expect(a).toEqual(b);
    expect(NONOGRAM_PRACTICE_BANK[6]).toContainEqual(a.solution);
    expect(a.clues).toEqual(nonogramClues(a.solution));
  });
});

describe("nonogramDailyStats", () => {
  const today = "2026-12-11";

  it("aggregates solved counts and streaks per size", () => {
    const stats = nonogramDailyStats(
      [
        "2026-12-11:5",
        "2026-12-10:5",
        "2026-12-09:5",
        "2026-12-11:8",
        "2026-12-11:6",
        "2026-12-10:6",
        "2026-12-09:6",
        "2026-12-08:6",
        "2026-12-06:6",
      ],
      today
    );

    expect(stats[5]).toEqual({ solved: 3, current: 3, best: 3 });
    expect(stats[6]).toEqual({ solved: 5, current: 4, best: 4 });
    expect(stats[8]).toEqual({ solved: 1, current: 1, best: 1 });
  });

  it("dedupes keys and ignores malformed dates", () => {
    const stats = nonogramDailyStats(
      ["2026-12-11:5", "2026-12-11:5", "garbage:5", "2026-12-01:7"],
      today
    );

    expect(stats[5]).toEqual({ solved: 1, current: 1, best: 1 });
    expect(stats[6]).toEqual({ solved: 0, current: 0, best: 0 });
  });
});
