import "server-only";

import { TRPCError } from "@trpc/server";
import { and, eq, inArray } from "drizzle-orm";

import { db, widgetGroups } from "@dashvu/db";

async function findDefaultGroup(userId: string, kind: string): Promise<string | null> {
  const [row] = await db
    .select({ id: widgetGroups.id })
    .from(widgetGroups)
    .where(
      and(
        eq(widgetGroups.userId, userId),
        eq(widgetGroups.kind, kind),
        eq(widgetGroups.isDefault, true)
      )
    )
    .limit(1);

  return row?.id ?? null;
}

/**
 * Resolve (find-or-create) the default widget instance for a user and widget
 * kind. All widgets of a kind join this instance by default, so they share the
 * name, settings, and content. `name` is used only when the instance is created.
 */
export async function resolveGroupForKind(
  userId: string,
  kind: string,
  name?: string
): Promise<string> {
  const existing = await findDefaultGroup(userId, kind);
  if (existing) return existing;

  try {
    const [created] = await db
      .insert(widgetGroups)
      .values({ userId, kind, name: name?.trim() || kind, isDefault: true })
      .returning();

    if (created) return created.id;
  } catch {
    // A concurrent request won the unique (userId, kind) default-group race;
    // fall through and re-select below.
  }

  const raced = await findDefaultGroup(userId, kind);
  if (!raced) {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Could not resolve widget group",
    });
  }

  return raced;
}

export interface WidgetGroupInput {
  id: string;
  kind: string;
  groupId?: string | null;
  instanceName?: string | null;
}

/**
 * Pure planning step for `saveLayout`: given the ownership lookup result
 * (group id → kind for every group owned by the user), decide which widgets
 * keep their supplied group and which kinds still need a default instance.
 * A supplied group survives only when it is owned **and** its kind matches
 * the widget's kind — otherwise the widget falls back to the default for its
 * own kind, preserving the per-widget semantics of the old sequential check.
 */
export function planGroupAssignments(
  widgets: readonly WidgetGroupInput[],
  ownedGroups: ReadonlyMap<string, string>
): { direct: Map<string, string>; defaults: { kind: string; name?: string | null }[] } {
  const direct = new Map<string, string>();
  const defaults: { kind: string; name?: string | null }[] = [];
  const defaultKinds = new Set<string>();

  for (const widget of widgets) {
    const ownedKind = widget.groupId ? ownedGroups.get(widget.groupId) : undefined;
    if (widget.groupId && ownedKind === widget.kind) {
      direct.set(widget.id, widget.groupId);
      continue;
    }
    if (!defaultKinds.has(widget.kind)) {
      defaultKinds.add(widget.kind);
      defaults.push({ kind: widget.kind, name: widget.instanceName });
    }
  }

  return { direct, defaults };
}

/**
 * Resolve the final group for every incoming widget placement in a constant
 * number of queries: one ownership lookup for all supplied groupIds, one
 * lookup for all existing defaults, and find-or-create only for kinds that
 * still have no default (rare; keeps the partial-unique-index race handling
 * in `resolveGroupForKind`).
 */
export async function resolveWidgetGroupIds(
  userId: string,
  widgets: readonly WidgetGroupInput[]
): Promise<Map<string, string>> {
  const supplied = new Set<string>();
  for (const widget of widgets) {
    if (widget.groupId) supplied.add(widget.groupId);
  }

  const ownedGroups = new Map<string, string>();
  if (supplied.size > 0) {
    const rows = await db
      .select({ id: widgetGroups.id, kind: widgetGroups.kind })
      .from(widgetGroups)
      .where(and(eq(widgetGroups.userId, userId), inArray(widgetGroups.id, [...supplied])));
    for (const row of rows) ownedGroups.set(row.id, row.kind);
  }

  const plan = planGroupAssignments(widgets, ownedGroups);
  const result = new Map(plan.direct);

  if (plan.defaults.length > 0) {
    const byKind = new Map<string, string | null | undefined>();
    for (const entry of plan.defaults) {
      if (!byKind.has(entry.kind)) byKind.set(entry.kind, entry.name);
    }

    const existing = await db
      .select({ id: widgetGroups.id, kind: widgetGroups.kind })
      .from(widgetGroups)
      .where(
        and(
          eq(widgetGroups.userId, userId),
          inArray(widgetGroups.kind, [...byKind.keys()]),
          eq(widgetGroups.isDefault, true)
        )
      );
    const defaults = new Map(existing.map((row) => [row.kind, row.id]));

    for (const [kind, name] of byKind) {
      if (!defaults.has(kind))
        defaults.set(kind, await resolveGroupForKind(userId, kind, name ?? undefined));
    }

    for (const widget of widgets) {
      if (result.has(widget.id)) continue;
      const groupId = defaults.get(widget.kind);
      if (!groupId) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Could not resolve widget group",
        });
      }
      result.set(widget.id, groupId);
    }
  }

  return result;
}
