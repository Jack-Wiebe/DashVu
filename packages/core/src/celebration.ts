/**
 * Victory banners and celebration particle specs for the play widgets.
 * Pure helpers so tier lines and the hand-rolled confetti are unit-tested.
 */

import { seededRandom } from "./daily-seed";

export interface WinBanner {
  label: string;
  big: boolean;
}

const WORD_TIERS: Record<number, string> = {
  1: "Genius",
  2: "Magnificent",
  3: "Impressive",
  4: "Splendid",
  5: "Great",
  6: "Phew!",
};

export function wordWinTier(guessCount: number): WinBanner {
  return { label: WORD_TIERS[guessCount] ?? "Solved!", big: guessCount <= 2 };
}

export function triviaWinTier(score: number, total: number): WinBanner {
  if (total > 0 && score === total) return { label: "Perfect!", big: true };
  const ratio = total > 0 ? score / total : 0;
  if (ratio >= 0.8) return { label: "Brilliant!", big: false };
  if (ratio >= 0.6) return { label: "Nice work", big: false };
  if (ratio >= 0.4) return { label: "Good effort", big: false };
  return { label: "Better luck tomorrow", big: false };
}

const NONOGRAM_TIERS: Record<number, string> = {
  5: "Warmed up",
  6: "Sharp!",
  8: "Crushed it",
};

export function nonogramWinTier(size: number, allThreeToday: boolean): WinBanner {
  if (allThreeToday) return { label: "Triple threat!", big: true };
  return { label: NONOGRAM_TIERS[size] ?? "Solved!", big: false };
}

export function typingBestBanner(wpm: number): WinBanner {
  return { label: `New best — ${wpm} wpm`, big: true };
}

export interface ConfettiSpec {
  x: number;
  y: number;
  dx: number;
  dy: number;
  rot: number;
  delayMs: number;
  durMs: number;
  size: number;
  stretched: boolean;
  round: boolean;
  color: string;
}

export const CONFETTI_COLORS = [
  "#34d399",
  "#fbbf24",
  "#60a5fa",
  "#f472b6",
  "#a78bfa",
  "#f97316",
] as const;

export function confettiParticles(seed: string, count: number): ConfettiSpec[] {
  const random = seededRandom(`confetti:${seed}`);
  const between = (min: number, max: number) => min + random() * (max - min);

  return Array.from({ length: Math.max(0, Math.floor(count)) }, () => ({
    x: between(38, 62),
    y: between(40, 55),
    dx: between(-42, 42),
    dy: between(-46, 18),
    rot: between(-540, 540),
    delayMs: Math.round(between(0, 140)),
    durMs: Math.round(between(750, 1250)),
    size: Math.round(between(5, 9)),
    stretched: random() < 0.45,
    round: random() < 0.25,
    color: CONFETTI_COLORS[Math.floor(random() * CONFETTI_COLORS.length)],
  }));
}
