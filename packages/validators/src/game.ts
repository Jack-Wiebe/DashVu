import { z } from "zod";

/** Games that persist per-user progress (the decision wheel is ephemeral). */
export const GAME_NAMES = ["wordGame", "trivia", "nonogram", "typingTest"] as const;

export const gameNameSchema = z.enum(GAME_NAMES);

export type GameName = z.infer<typeof gameNameSchema>;

export const gameKeySchema = z.string().min(1).max(40);

export const gameDataSchema = z
  .record(z.unknown())
  .refine((value) => JSON.stringify(value).length <= 20_000, "Game data is too large");

const gameScopeSchema = z.object({ groupId: z.string().min(1), game: gameNameSchema });

export const gameGetSchema = gameScopeSchema.extend({ key: gameKeySchema });

export const gameSaveSchema = gameGetSchema.extend({ data: gameDataSchema });

export const gameListSchema = gameScopeSchema.extend({
  limit: z.number().int().min(1).max(400).default(120),
});

export const triviaGetSchema = z.object({
  category: z.number().int().min(1).max(40).optional(),
  amount: z.number().int().min(1).max(20).default(10),
  fresh: z.boolean().default(false),
});
