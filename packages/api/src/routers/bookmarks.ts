import { TRPCError } from "@trpc/server";
import { and, asc, eq, sql } from "drizzle-orm";

import { bookmarkTitleFromUrl, normalizeBookmarkUrl } from "@dashvu/core";
import { bookmarks, db, widgetGroups } from "@dashvu/db";
import {
  bookmarkCreateSchema,
  bookmarkListSchema,
  bookmarkRemoveSchema,
  bookmarkReorderSchema,
  bookmarkUpdateSchema,
} from "@dashvu/validators";

import { fetchBookmarkMetadata } from "../bookmarks";
import { protectedProcedure, router } from "../trpc";

type BookmarkRow = typeof bookmarks.$inferSelect;

function serializeBookmark(row: BookmarkRow) {
  return {
    id: row.id,
    title: row.title,
    url: row.url,
    faviconUrl: row.faviconUrl,
    position: row.position,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

async function requireBookmarksGroup(userId: string, groupId: string): Promise<void> {
  const [row] = await db
    .select({ id: widgetGroups.id })
    .from(widgetGroups)
    .where(
      and(
        eq(widgetGroups.id, groupId),
        eq(widgetGroups.userId, userId),
        eq(widgetGroups.kind, "bookmarks")
      )
    )
    .limit(1);
  if (!row) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Widget instance not found" });
  }
}

async function requireBookmarkOwned(userId: string, bookmarkId: string): Promise<BookmarkRow> {
  const [row] = await db
    .select({ bookmark: bookmarks })
    .from(bookmarks)
    .innerJoin(widgetGroups, eq(bookmarks.groupId, widgetGroups.id))
    .where(
      and(
        eq(bookmarks.id, bookmarkId),
        eq(widgetGroups.userId, userId),
        eq(widgetGroups.kind, "bookmarks")
      )
    )
    .limit(1);
  if (!row) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Bookmark not found" });
  }
  return row.bookmark;
}

async function resolveMetadata(url: string): Promise<{ title: string; faviconUrl: string | null }> {
  try {
    const metadata = await fetchBookmarkMetadata(url);
    return { title: metadata.title, faviconUrl: metadata.faviconUrl };
  } catch {
    return { title: bookmarkTitleFromUrl(url), faviconUrl: null };
  }
}

async function assertUniqueUrl(
  groupId: string,
  normalizedUrl: string,
  excludeId?: string
): Promise<void> {
  const rows = await db
    .select({ id: bookmarks.id, url: bookmarks.url })
    .from(bookmarks)
    .where(eq(bookmarks.groupId, groupId));
  const duplicate = rows.some(
    (row) => row.id !== excludeId && normalizeBookmarkUrl(row.url) === normalizedUrl
  );
  if (duplicate) {
    throw new TRPCError({ code: "CONFLICT", message: "Bookmark already exists" });
  }
}

export const bookmarksRouter = router({
  list: protectedProcedure.input(bookmarkListSchema).query(async ({ ctx, input }) => {
    await requireBookmarksGroup(ctx.session.user.id, input.groupId);
    const rows = await db
      .select()
      .from(bookmarks)
      .where(eq(bookmarks.groupId, input.groupId))
      .orderBy(asc(bookmarks.position), asc(bookmarks.createdAt));
    return rows.map(serializeBookmark);
  }),

  create: protectedProcedure.input(bookmarkCreateSchema).mutation(async ({ ctx, input }) => {
    await requireBookmarksGroup(ctx.session.user.id, input.groupId);
    const normalized = normalizeBookmarkUrl(input.url);
    if (!normalized) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "Invalid URL" });
    }
    await assertUniqueUrl(input.groupId, normalized);

    const providedTitle = input.title?.trim();
    const metadata = providedTitle ? null : await resolveMetadata(normalized);
    const title = providedTitle || metadata?.title || bookmarkTitleFromUrl(normalized);
    const faviconUrl = metadata?.faviconUrl ?? null;
    const [max] = await db
      .select({ position: sql<number>`coalesce(max(${bookmarks.position}), -1)` })
      .from(bookmarks)
      .where(eq(bookmarks.groupId, input.groupId));
    const [row] = await db
      .insert(bookmarks)
      .values({
        groupId: input.groupId,
        url: normalized,
        title,
        faviconUrl,
        position: (max?.position ?? -1) + 1,
      })
      .returning();
    return serializeBookmark(row);
  }),

  update: protectedProcedure.input(bookmarkUpdateSchema).mutation(async ({ ctx, input }) => {
    const existing = await requireBookmarkOwned(ctx.session.user.id, input.id);
    const values: Partial<typeof bookmarks.$inferInsert> = { updatedAt: new Date() };
    if (input.url !== undefined) {
      const normalized = normalizeBookmarkUrl(input.url);
      if (!normalized) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Invalid URL" });
      }
      await assertUniqueUrl(existing.groupId, normalized, existing.id);
      values.url = normalized;
      if (input.title === undefined) {
        const metadata = await resolveMetadata(normalized);
        values.title = metadata.title;
        values.faviconUrl = metadata.faviconUrl;
      } else {
        values.faviconUrl = null;
      }
    }
    if (input.title !== undefined) values.title = input.title.trim();

    const [row] = await db
      .update(bookmarks)
      .set(values)
      .where(eq(bookmarks.id, input.id))
      .returning();
    return serializeBookmark(row);
  }),

  remove: protectedProcedure.input(bookmarkRemoveSchema).mutation(async ({ ctx, input }) => {
    await requireBookmarkOwned(ctx.session.user.id, input.id);
    await db.delete(bookmarks).where(eq(bookmarks.id, input.id));
    return { ok: true } as const;
  }),

  reorder: protectedProcedure.input(bookmarkReorderSchema).mutation(async ({ ctx, input }) => {
    await requireBookmarksGroup(ctx.session.user.id, input.groupId);
    const rows = await db
      .select({ id: bookmarks.id })
      .from(bookmarks)
      .where(eq(bookmarks.groupId, input.groupId));
    if (rows.length !== input.ids.length || rows.some((row) => !input.ids.includes(row.id))) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "Invalid bookmark order" });
    }
    for (let position = 0; position < input.ids.length; position += 1) {
      await db
        .update(bookmarks)
        .set({ position, updatedAt: new Date() })
        .where(eq(bookmarks.id, input.ids[position]));
    }
    return { ok: true } as const;
  }),
});
