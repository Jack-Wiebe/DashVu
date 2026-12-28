/** Typing test metrics and personal-record comparisons. Pure functions. */

export const TYPING_DURATIONS = [15, 30, 60] as const;

export type TypingDuration = (typeof TYPING_DURATIONS)[number];

export interface TypingResult {
  wpm: number;
  accuracy: number;
}

export function computeTypingResult(input: {
  durationMs: number;
  typedChars: number;
  correctChars: number;
}): TypingResult {
  const minutes = input.durationMs / 60_000;
  const wpm = minutes > 0 ? Math.round(input.correctChars / 5 / minutes) : 0;
  const accuracy =
    input.typedChars > 0 ? Math.round((input.correctChars / input.typedChars) * 100) : 100;

  return {
    wpm: Math.max(0, wpm),
    accuracy: Math.min(100, Math.max(0, accuracy)),
  };
}

export function isPersonalBest(
  previous: TypingResult | null | undefined,
  next: TypingResult
): boolean {
  if (!previous) return true;
  if (next.wpm !== previous.wpm) return next.wpm > previous.wpm;
  return next.accuracy > previous.accuracy;
}

const TYPING_WORD_POOL =
  "the be to of and a in that have it for not on with he as you do at this but his by from they we say her she or an will my one all would there their what so up out if about who get which go me when make can like time no just him know take people into year your good some could them see other than then now look only come its over think also back after use two how our work first well way even new want because any these give day most us is are was were been has had did does going made many much before right too through where while should because does another".split(
    " "
  );

export function typingText(wordCount = 40, random: () => number = Math.random): string {
  const words: string[] = [];
  for (let i = 0; i < wordCount; i += 1) {
    words.push(TYPING_WORD_POOL[Math.floor(random() * TYPING_WORD_POOL.length)]);
  }
  return words.join(" ");
}
