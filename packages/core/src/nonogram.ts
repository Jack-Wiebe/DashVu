/**
 * Mini nonogram (picross) — solver, puzzle pools and helpers.
 *
 * Daily puzzles are deterministic per date + size (each size has its own
 * daily puzzle); practice puzzles are drawn from a separate pool by seed.
 * Both pools were generated offline and every puzzle is verified to have
 * exactly one solution (puzzles with ambiguous clues would mark a valid
 * alternative solution as "not solved").
 */

import { dailyIndexFromKey } from "./daily-seed";
import { NONOGRAM_DAILY_PATTERNS, NONOGRAM_PRACTICE_PATTERNS } from "./nonogram-bank";
import { computeStreak } from "./word-game";

export type NonogramGrid = boolean[][];

export const NONOGRAM_SIZES = [5, 6, 8] as const;

export type NonogramSize = (typeof NONOGRAM_SIZES)[number];

export function parsePattern(rows: readonly string[]): NonogramGrid {
  return rows.map((row) => [...row].map((char) => char === "#"));
}

function parsePool(
  patterns: Record<number, readonly (readonly string[])[]>
): Record<NonogramSize, NonogramGrid[]> {
  const out = {} as Record<NonogramSize, NonogramGrid[]>;
  for (const size of NONOGRAM_SIZES) {
    out[size] = (patterns[size] ?? []).map(parsePattern);
  }
  return out;
}

export const NONOGRAM_DAILY_BANK: Record<NonogramSize, NonogramGrid[]> =
  parsePool(NONOGRAM_DAILY_PATTERNS);

export const NONOGRAM_PRACTICE_BANK: Record<NonogramSize, NonogramGrid[]> = parsePool(
  NONOGRAM_PRACTICE_PATTERNS
);

export interface NonogramClues {
  rows: number[][];
  cols: number[][];
}

export interface NonogramPuzzle {
  size: NonogramSize;
  solution: NonogramGrid;
  clues: NonogramClues;
}

export function cluesForLine(line: readonly boolean[]): number[] {
  const runs: number[] = [];
  let run = 0;
  for (const filled of line) {
    if (filled) {
      run += 1;
    } else if (run > 0) {
      runs.push(run);
      run = 0;
    }
  }
  if (run > 0) runs.push(run);
  return runs;
}

export function nonogramClues(grid: NonogramGrid): NonogramClues {
  const size = grid.length;
  const cols = Array.from({ length: size }, (_, x) => grid.map((row) => row[x]));

  return {
    rows: grid.map(cluesForLine),
    cols: cols.map(cluesForLine),
  };
}

export function emptyGrid(size = 6): NonogramGrid {
  return Array.from({ length: size }, () => Array.from({ length: size }, () => false));
}

export function isNonogramSolved(grid: NonogramGrid, solution: NonogramGrid): boolean {
  if (grid.length !== solution.length) return false;
  return grid.every(
    (row, y) => row.length === solution[y].length && row.every((cell, x) => cell === solution[y][x])
  );
}

function runsFromMask(mask: number, length: number): number[] {
  const runs: number[] = [];
  let run = 0;
  for (let i = 0; i < length; i += 1) {
    if ((mask >> i) & 1) {
      run += 1;
    } else if (run > 0) {
      runs.push(run);
      run = 0;
    }
  }
  if (run > 0) runs.push(run);
  return runs;
}

function candidatesForClue(clue: readonly number[], length: number): number[] {
  const out: number[] = [];
  for (let mask = 0; mask < 1 << length; mask += 1) {
    const runs = runsFromMask(mask, length);
    if (runs.length === clue.length && runs.every((run, index) => run === clue[index])) {
      out.push(mask);
    }
  }
  return out;
}

/**
 * Counts solutions to a nonogram clue set, stopping at `limit`. Used by tests
 * to guarantee every bank puzzle has a unique solution.
 */
export function countSolutions(clues: NonogramClues, limit = 2): number {
  const height = clues.rows.length;
  const width = clues.cols.length;
  const rowCandidates = clues.rows.map((clue) => candidatesForClue(clue, width));
  const colCandidates = clues.cols.map((clue) => candidatesForClue(clue, height));

  if (rowCandidates.some((candidates) => candidates.length === 0)) return 0;
  if (colCandidates.some((candidates) => candidates.length === 0)) return 0;

  let count = 0;

  const search = (y: number, prefixes: number[]) => {
    if (count >= limit) return;
    if (y === height) {
      count += 1;
      return;
    }

    const maskBits = (1 << (y + 1)) - 1;

    for (const row of rowCandidates[y]) {
      const next = new Array<number>(width);
      let ok = true;

      for (let x = 0; x < width; x += 1) {
        const prefix = prefixes[x] | ((((row >> x) & 1) << y) >>> 0);
        if (!colCandidates[x].some((candidate) => (candidate & maskBits) === prefix)) {
          ok = false;
          break;
        }
        next[x] = prefix;
      }

      if (ok) search(y + 1, next);
      if (count >= limit) return;
    }
  };

  search(0, new Array<number>(width).fill(0));
  return count;
}

export function dailyNonogram(dateKey: string, size: NonogramSize): NonogramPuzzle {
  const pool = NONOGRAM_DAILY_BANK[size];
  const index = dailyIndexFromKey(`nonogram:${dateKey}:${size}`, pool.length);
  const solution = pool[index];
  return { size, solution, clues: nonogramClues(solution) };
}

export function practiceNonogram(size: NonogramSize, seed: string): NonogramPuzzle {
  const pool = NONOGRAM_PRACTICE_BANK[size];
  const index = dailyIndexFromKey(`nonogram-practice:${seed}`, pool.length);
  const solution = pool[index];
  return { size, solution, clues: nonogramClues(solution) };
}

export interface NonogramSizeStats {
  solved: number;
  current: number;
  best: number;
}

/**
 * Aggregates daily completion keys (`YYYY-MM-DD:<size>`) into per-size stats.
 */
export function nonogramDailyStats(
  keys: readonly string[],
  todayKey: string
): Record<NonogramSize, NonogramSizeStats> {
  const result = {} as Record<NonogramSize, NonogramSizeStats>;

  for (const size of NONOGRAM_SIZES) {
    const suffix = `:${size}`;
    const dates = [
      ...new Set(
        keys
          .filter((key) => key.endsWith(suffix))
          .map((key) => key.slice(0, key.length - suffix.length))
          .filter((date) => /^\d{4}-\d{2}-\d{2}$/.test(date))
      ),
    ];
    const { current, best } = computeStreak(dates, todayKey);
    result[size] = { solved: dates.length, current, best };
  }

  return result;
}
