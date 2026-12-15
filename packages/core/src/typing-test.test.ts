import { describe, expect, it } from "vitest";

import { computeTypingResult, isPersonalBest, typingText } from "./typing-test";

describe("computeTypingResult", () => {
  it("computes WPM from correct characters over the duration", () => {
    // 60s, 300 typed chars, 290 correct → 290 / 5 / 1 min = 58 wpm.
    expect(computeTypingResult({ durationMs: 60_000, typedChars: 300, correctChars: 290 })).toEqual(
      {
        wpm: 58,
        accuracy: 97,
      }
    );
  });

  it("scales for shorter durations", () => {
    // 15s (0.25 min), 100 correct chars → 100 / 5 / 0.25 = 80 wpm.
    expect(computeTypingResult({ durationMs: 15_000, typedChars: 100, correctChars: 100 })).toEqual(
      {
        wpm: 80,
        accuracy: 100,
      }
    );
  });

  it("handles empty input", () => {
    expect(computeTypingResult({ durationMs: 0, typedChars: 0, correctChars: 0 })).toEqual({
      wpm: 0,
      accuracy: 100,
    });
    expect(computeTypingResult({ durationMs: 30_000, typedChars: 0, correctChars: 0 })).toEqual({
      wpm: 0,
      accuracy: 100,
    });
  });
});

describe("isPersonalBest", () => {
  it("treats the first result as a record", () => {
    expect(isPersonalBest(null, { wpm: 50, accuracy: 90 })).toBe(true);
  });

  it("compares WPM first, then accuracy", () => {
    expect(isPersonalBest({ wpm: 50, accuracy: 95 }, { wpm: 51, accuracy: 90 })).toBe(true);
    expect(isPersonalBest({ wpm: 50, accuracy: 95 }, { wpm: 50, accuracy: 96 })).toBe(true);
    expect(isPersonalBest({ wpm: 50, accuracy: 95 }, { wpm: 50, accuracy: 95 })).toBe(false);
    expect(isPersonalBest({ wpm: 50, accuracy: 95 }, { wpm: 49, accuracy: 99 })).toBe(false);
  });
});

describe("typingText", () => {
  it("returns the requested word count deterministically with a custom RNG", () => {
    const random = () => 0;
    const text = typingText(10, random);

    expect(text.split(" ")).toHaveLength(10);
    expect(typingText(10, random)).toBe(text);
  });
});
