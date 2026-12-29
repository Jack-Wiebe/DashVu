import { z } from "zod";

export const habitNameSchema = z.string().trim().min(1).max(60);

export const habitCadenceSchema = z.enum(["daily", "weekly"]);

export const habitTargetPerWeekSchema = z.number().int().min(1).max(7);

export const habitColorSchema = z
  .string()
  .regex(/^#[0-9a-f]{6}$/i, "Expected a hex color")
  .nullable();

export const habitCreateSchema = z
  .object({
    name: habitNameSchema,
    cadence: habitCadenceSchema,
    targetPerWeek: habitTargetPerWeekSchema.optional(),
    color: habitColorSchema.optional(),
  })
  .refine((value) => value.cadence === "daily" || value.targetPerWeek !== undefined, {
    message: "Weekly habits need a target per week",
    path: ["targetPerWeek"],
  });

export const habitUpdateSchema = z.object({
  id: z.string().min(1),
  name: habitNameSchema.optional(),
  cadence: habitCadenceSchema.optional(),
  targetPerWeek: habitTargetPerWeekSchema.optional(),
  color: habitColorSchema.optional(),
});

export const habitRemoveSchema = z.object({ id: z.string().min(1) });

export const habitListSchema = z.object({
  from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

export const habitCheckinToggleSchema = z.object({
  habitId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected a YYYY-MM-DD date"),
});

export const habitsSettingsSchema = z.object({
  habitIds: z.array(z.string().min(1)).optional(),
});

/** Mini nonogram-style settings schemas live here too so widgets parse defensively. */
export const countdownSettingsSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().min(1),
        label: z.string().trim().min(1).max(60),
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      })
    )
    .max(8)
    .optional(),
});

export const worldClockSettingsSchema = z.object({
  cities: z.array(z.string().min(1)).max(12).optional(),
  hour12: z.boolean().optional(),
});

export const focusTimerSettingsSchema = z.object({
  workMin: z.number().int().min(1).max(180).optional(),
  breakMin: z.number().int().min(1).max(60).optional(),
  status: z.enum(["idle", "running", "paused"]).optional(),
  mode: z.enum(["work", "break"]).optional(),
  endsAt: z.number().nullable().optional(),
  remainingMs: z.number().nonnegative().optional(),
});
