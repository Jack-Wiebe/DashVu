/** Trivia helpers: categories, scoring, and Open Trivia DB text decoding. */

export interface TriviaCategory {
  id: number;
  label: string;
}

export const TRIVIA_CATEGORIES: readonly TriviaCategory[] = [
  { id: 9, label: "General" },
  { id: 11, label: "Movies" },
  { id: 12, label: "Music" },
  { id: 15, label: "Video games" },
  { id: 17, label: "Science" },
  { id: 18, label: "Computers" },
  { id: 21, label: "Sports" },
  { id: 22, label: "Geography" },
  { id: 23, label: "History" },
];

export function scoreTrivia(
  answers: readonly (number | null)[],
  correct: readonly number[]
): number {
  let score = 0;
  answers.forEach((answer, index) => {
    if (answer !== null && answer === correct[index]) score += 1;
  });
  return score;
}

const HTML_ENTITIES: Record<string, string> = {
  "&quot;": '"',
  "&#039;": "'",
  "&#39;": "'",
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&eacute;": "é",
  "&deg;": "°",
  "&hellip;": "…",
  "&ndash;": "–",
  "&mdash;": "—",
};

/** Open Trivia DB returns HTML-escaped text; decode it for display. */
export function decodeTriviaText(input: string): string {
  return input
    .replace(/&[a-zA-Z#0-9]+;/g, (entity) => HTML_ENTITIES[entity] ?? entity)
    .replace(/<[^>]*>/g, "");
}
