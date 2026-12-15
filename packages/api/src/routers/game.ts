import { TRPCError } from "@trpc/server";
import { and, desc, eq } from "drizzle-orm";

import { db, gameRecords, widgetGroups } from "@dashvu/db";
import { gameGetSchema, gameListSchema, gameSaveSchema, type GameName } from "@dashvu/validators";

import { protectedProcedure, router } from "../trpc";

/** Verifies the group exists, belongs to the user, and is an instance of this game kind. */
async function requireOwnedGroup(userId: string, groupId: string, game: GameName): Promise<void> {
  const [row] = await db
    .select({ id: widgetGroups.id })
    .from(widgetGroups)
    .where(
      and(
        eq(widgetGroups.id, groupId),
        eq(widgetGroups.userId, userId),
        eq(widgetGroups.kind, game)
      )
    )
    .limit(1);

  if (!row) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Widget instance not found" });
  }
}

export const gameRouter = router({
  get: protectedProcedure.input(gameGetSchema).query(async ({ ctx, input }) => {
    await requireOwnedGroup(ctx.session.user.id, input.groupId, input.game);

    const [row] = await db
      .select({ key: gameRecords.key, data: gameRecords.data })
      .from(gameRecords)
      .where(
        and(
          eq(gameRecords.groupId, input.groupId),
          eq(gameRecords.game, input.game),
          eq(gameRecords.key, input.key)
        )
      )
      .limit(1);

    return row ?? null;
  }),

  save: protectedProcedure.input(gameSaveSchema).mutation(async ({ ctx, input }) => {
    await requireOwnedGroup(ctx.session.user.id, input.groupId, input.game);

    const [row] = await db
      .insert(gameRecords)
      .values({
        groupId: input.groupId,
        game: input.game,
        key: input.key,
        data: input.data,
      })
      .onConflictDoUpdate({
        target: [gameRecords.groupId, gameRecords.game, gameRecords.key],
        set: { data: input.data, updatedAt: new Date() },
      })
      .returning({ key: gameRecords.key, data: gameRecords.data });

    return row;
  }),

  list: protectedProcedure.input(gameListSchema).query(async ({ ctx, input }) => {
    await requireOwnedGroup(ctx.session.user.id, input.groupId, input.game);

    const rows = await db
      .select({
        key: gameRecords.key,
        data: gameRecords.data,
        createdAt: gameRecords.createdAt,
      })
      .from(gameRecords)
      .where(and(eq(gameRecords.groupId, input.groupId), eq(gameRecords.game, input.game)))
      .orderBy(desc(gameRecords.key))
      .limit(input.limit);

    return rows.map((row) => ({
      key: row.key,
      data: row.data,
      createdAt: row.createdAt.toISOString(),
    }));
  }),
});
