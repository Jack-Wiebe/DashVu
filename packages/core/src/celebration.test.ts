import { describe, expect, it } from "vitest";

import {
  CONFETTI_COLORS,
  confettiParticles,
  nonogramWinTier,
  triviaWinTier,
  typingBestBanner,
  wordWinTier,
} from "./celebration";

describe("wordWinTier", () => {
  it("labels each guess count and flags the big moments", () => {
    expect(wordWinTier(1)).toEqual({ label: "Genius", big: true });
    expect(wordWinTier(2)).toEqual({ label: "Magnificent", big: true });
    expect(wordWinTier(3)).toEqual({ label: "Impressive", big: false });
    expect(wordWinTier(4)).toEqual({ label: "Splendid", big: false });
    expect(wordWinTier(5)).toEqual({ label: "Great", big: false });
    expect(wordWinTier(6)).toEqual({ label: "Phew!", big: false });
    expect(wordWinTier(9)).toEqual({ label: "Solved!", big: false });
  });
});

describe("triviaWinTier", () => {
  it("tiers by score ratio and makes a perfect score big", () => {
    expect(triviaWinTier(10, 10)).toEqual({ label: "Perfect!", big: true });
    expect(triviaWinTier(9, 10)).toEqual({ label: "Brilliant!", big: false });
    expect(triviaWinTier(8, 10)).toEqual({ label: "Brilliant!", big: false });
    expect(triviaWinTier(6, 10)).toEqual({ label: "Nice work", big: false });
    expect(triviaWinTier(4, 10)).toEqual({ label: "Good effort", big: false });
    expect(triviaWinTier(2, 10)).toEqual({ label: "Better luck tomorrow", big: false });
    expect(triviaWinTier(0, 0)).toEqual({ label: "Better luck tomorrow", big: false });
  });
});

describe("nonogramWinTier", () => {
  it("labels per size and upgrades to big when all three dailies are done", () => {
    expect(nonogramWinTier(5, false)).toEqual({ label: "Warmed up", big: false });
    expect(nonogramWinTier(6, false)).toEqual({ label: "Sharp!", big: false });
    expect(nonogramWinTier(8, false)).toEqual({ label: "Crushed it", big: false });
    expect(nonogramWinTier(8, true)).toEqual({ label: "Triple threat!", big: true });
    expect(nonogramWinTier(7, false)).toEqual({ label: "Solved!", big: false });
  });
});

describe("typingBestBanner", () => {
  it("incorporates the new WPM and is always a big banner", () => {
    expect(typingBestBanner(72)).toEqual({ label: "New best — 72 wpm", big: true });
  });
});

describe("confettiParticles", () => {
  it("returns the requested count with deterministic specs per seed", () => {
    const first = confettiParticles("day-1", 20);
    const second = confettiParticles("day-1", 20);
    const other = confettiParticles("day-2", 20);

    expect(first).toHaveLength(20);
    expect(first).toEqual(second);
    expect(first).not.toEqual(other);
    expect(confettiParticles("day-1", 0)).toEqual([]);
  });

  it("keeps every value within sane ranges", () => {
    for (const particle of confettiParticles("range-check", 120)) {
      expect(particle.x).toBeGreaterThanOrEqual(38);
      expect(particle.x).toBeLessThanOrEqual(62);
      expect(particle.y).toBeGreaterThanOrEqual(40);
      expect(particle.y).toBeLessThanOrEqual(55);
      expect(Math.abs(particle.dx)).toBeLessThanOrEqual(42);
      expect(particle.dy).toBeGreaterThanOrEqual(-46);
      expect(particle.dy).toBeLessThanOrEqual(18);
      expect(Math.abs(particle.rot)).toBeLessThanOrEqual(540);
      expect(particle.delayMs).toBeGreaterThanOrEqual(0);
      expect(particle.delayMs).toBeLessThanOrEqual(140);
      expect(particle.durMs).toBeGreaterThanOrEqual(750);
      expect(particle.durMs).toBeLessThanOrEqual(1250);
      expect(particle.size).toBeGreaterThanOrEqual(5);
      expect(particle.size).toBeLessThanOrEqual(9);
      expect(CONFETTI_COLORS).toContain(particle.color);
    }
  });
});
