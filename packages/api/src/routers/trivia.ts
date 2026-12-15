import "server-only";

import { TRPCError } from "@trpc/server";
import { decodeTriviaText } from "@dashvu/core";
import { triviaGetSchema } from "@dashvu/validators";

import { fetchCached } from "../cache";
import { fetchWithRetry } from "../http";
import { rateLimit } from "../ratelimit";
import { protectedProcedure, router } from "../trpc";

const policy = { points: 30, windowMs: 60 * 1000 };
const CACHE_TTL_MS = 10 * 60 * 1000;

interface RawQuestion {
  category: string;
  difficulty: string;
  question: string;
  correct_answer: string;
  incorrect_answers: string[];
}

export interface TriviaQuestion {
  question: string;
  correct: string;
  answers: string[];
  category: string;
  difficulty: string;
}

async function fetchTriviaSet(
  category: number | undefined,
  amount: number,
  fresh: boolean
): Promise<TriviaQuestion[]> {
  rateLimit(policy, "openTrivia");

  const load = async () => {
    const url = new URL("https://opentdb.com/api.php");
    url.searchParams.set("amount", String(amount));
    url.searchParams.set("type", "multiple");
    if (category !== undefined) url.searchParams.set("category", String(category));

    const response = await fetchWithRetry(url, { timeoutMs: 10_000 });
    if (!response.ok) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: `Trivia request failed (${response.status})`,
      });
    }

    const data = (await response.json()) as { response_code?: number; results?: RawQuestion[] };
    if (data.response_code !== 0 || !data.results || data.results.length === 0) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Trivia returned no questions",
      });
    }

    return data.results.map((question) => ({
      question: decodeTriviaText(question.question),
      correct: decodeTriviaText(question.correct_answer),
      answers: [question.correct_answer, ...question.incorrect_answers].map(decodeTriviaText),
      category: decodeTriviaText(question.category),
      difficulty: question.difficulty,
    }));
  };

  if (fresh) return load();

  return fetchCached(`openTrivia:${category ?? "any"}:${amount}`, CACHE_TTL_MS, load);
}

export const triviaRouter = router({
  getSet: protectedProcedure.input(triviaGetSchema).query(async ({ input }) => {
    return fetchTriviaSet(input.category, input.amount, input.fresh);
  }),
});
