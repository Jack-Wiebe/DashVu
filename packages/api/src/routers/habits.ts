import { TRPCError } from "@trpc/server";
import { and, asc, eq, gte } from "drizzle-orm";

import { db, habitCheckins, habits } from "@dashvu/db";
import {
  habitCheckinToggleSchema,
  habitCreateSchema,
  habitListSchema,
  habitRemoveSchema,
  habitUpdateSchema,
} from "@dashvu/validators";

import { protectedProcedure, router } from "../trpc";

type HabitRow = typeof habits.$inferSelect;

function serializeHabit(row: HabitRow, checkins: string[]) {
  return {
    id: row.id,
    name: row.name,
    cadence: row.cadence as "daily" | "weekly",
    targetPerWeek: row.targetPerWeek,
    color: row.color,
    checkins,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

async function requireHabitOwned(userId: string, habitId: string): Promise<HabitRow> {
  const [row] = await db
    .select()
    .from(habits)
    .where(and(eq(habits.id, habitId), eq(habits.userId, userId)))
    .limit(1);
  if (!row) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Habit not found" });
  }
  return row;
}

export const habitsRouter = router({
  list: protectedProcedure.input(habitListSchema).query(async ({ ctx, input }) => {
    const userId = ctx.session.user.id;
    const rows = await db
      .select()
      .from(habits)
      .where(eq(habits.userId, userId))
      .orderBy(asc(habits.createdAt));

    const conditions = [eq(habits.userId, userId)];
    if (input.from) conditions.push(gte(habitCheckins.date, input.from));
    const checkinRows = await db
      .select({ habitId: habitCheckins.habitId, date: habitCheckins.date })
      .from(habitCheckins)
      .innerJoin(habits, eq(habitCheckins.habitId, habits.id))
      .where(and(...conditions))
      .orderBy(asc(habitCheckins.date));

    const byHabit = new Map<string, string[]>();
    for (const row of checkinRows) {
      const list = byHabit.get(row.habitId) ?? [];
      list.push(row.date);
      byHabit.set(row.habitId, list);
    }

    return rows.map((row) => serializeHabit(row, byHabit.get(row.id) ?? []));
  }),

  create: protectedProcedure.input(habitCreateSchema).mutation(async ({ ctx, input }) => {
    const [row] = await db
      .insert(habits)
      .values({
        userId: ctx.session.user.id,
        name: input.name,
        cadence: input.cadence,
        targetPerWeek: input.cadence === "weekly" ? (input.targetPerWeek ?? 1) : null,
        color: input.color ?? null,
      })
      .returning();
    return serializeHabit(row, []);
  }),

  update: protectedProcedure.input(habitUpdateSchema).mutation(async ({ ctx, input }) => {
    const existing = await requireHabitOwned(ctx.session.user.id, input.id);
    const cadence = input.cadence ?? (existing.cadence as "daily" | "weekly");
    let targetPerWeek: number | null;
    if (cadence === "weekly") {
      targetPerWeek = input.targetPerWeek ?? existing.targetPerWeek;
      if (targetPerWeek === null || targetPerWeek === undefined || targetPerWeek < 1) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Weekly habits need a target per week",
        });
      }
    } else {
      targetPerWeek = null;
    }

    const [row] = await db
      .update(habits)
      .set({
        name: input.name ?? existing.name,
        cadence,
        targetPerWeek,
        color: input.color !== undefined ? input.color : existing.color,
        updatedAt: new Date(),
      })
      .where(eq(habits.id, input.id))
      .returning();
    return serializeHabit(row, []);
  }),

  remove: protectedProcedure.input(habitRemoveSchema).mutation(async ({ ctx, input }) => {
    await requireHabitOwned(ctx.session.user.id, input.id);
    await db.delete(habits).where(eq(habits.id, input.id));
    return { ok: true } as const;
  }),

  toggleCheckin: protectedProcedure
    .input(habitCheckinToggleSchema)
    .mutation(async ({ ctx, input }) => {
      await requireHabitOwned(ctx.session.user.id, input.habitId);
      const [existing] = await db
        .select({ id: habitCheckins.id })
        .from(habitCheckins)
        .where(and(eq(habitCheckins.habitId, input.habitId), eq(habitCheckins.date, input.date)))
        .limit(1);
      if (existing) {
        await db.delete(habitCheckins).where(eq(habitCheckins.id, existing.id));
        return { date: input.date, checked: false } as const;
      }
      await db.insert(habitCheckins).values({ habitId: input.habitId, date: input.date });
      return { date: input.date, checked: true } as const;
    }),
});
