import { TRPCError } from "@trpc/server";
import { and, asc, eq, sql } from "drizzle-orm";

import { textToDoc } from "@dashvu/core";
import { db, notePages, notes, widgetGroups } from "@dashvu/db";
import {
  NOTE_MAX_PAGES,
  NOTE_MAX_SECTIONS,
  notePageCreateSchema,
  notePageListSchema,
  notePageRemoveSchema,
  notePageRenameSchema,
  notePageReorderSchema,
  noteReceiveSchema,
  noteSectionCreateSchema,
  noteSectionListSchema,
  noteSectionMoveSchema,
  noteSectionRemoveSchema,
  noteSectionReorderSchema,
  noteSectionUpdateSchema,
} from "@dashvu/validators";

import { protectedProcedure, router } from "../trpc";

type PageRow = typeof notePages.$inferSelect;
type NoteRow = typeof notes.$inferSelect;

function serializePage(row: PageRow) {
  return {
    id: row.id,
    name: row.name,
    position: row.position,
    isInbox: row.isInbox,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function serializeSection(row: NoteRow) {
  return {
    id: row.id,
    pageId: row.pageId,
    position: row.position,
    content: row.content,
    text: row.text,
    source: row.source,
    url: row.url,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

const firstPageId = (groupId: string) => `${groupId}:page-1`;

async function requireNotesGroup(userId: string, groupId: string): Promise<void> {
  const [row] = await db
    .select({ id: widgetGroups.id })
    .from(widgetGroups)
    .where(
      and(
        eq(widgetGroups.id, groupId),
        eq(widgetGroups.userId, userId),
        eq(widgetGroups.kind, "notes")
      )
    )
    .limit(1);

  if (!row) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Widget instance not found" });
  }
}

async function requirePageOwned(userId: string, pageId: string): Promise<PageRow> {
  const [row] = await db
    .select({ page: notePages })
    .from(notePages)
    .innerJoin(widgetGroups, eq(notePages.groupId, widgetGroups.id))
    .where(
      and(eq(notePages.id, pageId), eq(widgetGroups.userId, userId), eq(widgetGroups.kind, "notes"))
    )
    .limit(1);

  if (!row) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Page not found" });
  }
  return row.page;
}

async function requireSectionOwned(userId: string, sectionId: string): Promise<NoteRow> {
  const [row] = await db
    .select({ section: notes })
    .from(notes)
    .innerJoin(notePages, eq(notes.pageId, notePages.id))
    .innerJoin(widgetGroups, eq(notePages.groupId, widgetGroups.id))
    .where(
      and(eq(notes.id, sectionId), eq(widgetGroups.userId, userId), eq(widgetGroups.kind, "notes"))
    )
    .limit(1);

  if (!row) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Note section not found" });
  }
  return row.section;
}

async function listGroupPages(groupId: string): Promise<PageRow[]> {
  return db
    .select()
    .from(notePages)
    .where(eq(notePages.groupId, groupId))
    .orderBy(asc(notePages.position), asc(notePages.createdAt));
}

async function ensureFirstPage(groupId: string): Promise<PageRow[]> {
  const existing = await listGroupPages(groupId);
  if (existing.some((page) => !page.isInbox)) return existing;

  await db
    .insert(notePages)
    .values({
      id: firstPageId(groupId),
      groupId,
      name: "Page 1",
      position: 0,
      isInbox: false,
    })
    .onConflictDoNothing();

  return listGroupPages(groupId);
}

async function nextPagePosition(groupId: string): Promise<number> {
  const [max] = await db
    .select({ position: sql<number>`coalesce(max(${notePages.position}), -1)` })
    .from(notePages)
    .where(eq(notePages.groupId, groupId));
  return (max?.position ?? -1) + 1;
}

async function nextSectionPosition(pageId: string): Promise<number> {
  const [max] = await db
    .select({ position: sql<number>`coalesce(max(${notes.position}), -1)` })
    .from(notes)
    .where(eq(notes.pageId, pageId));
  return (max?.position ?? -1) + 1;
}

export const notesRouter = router({
  pages: protectedProcedure.input(notePageListSchema).query(async ({ ctx, input }) => {
    await requireNotesGroup(ctx.session.user.id, input.groupId);
    const pages = await ensureFirstPage(input.groupId);
    return pages.map(serializePage);
  }),

  createPage: protectedProcedure.input(notePageCreateSchema).mutation(async ({ ctx, input }) => {
    await requireNotesGroup(ctx.session.user.id, input.groupId);
    const pages = await listGroupPages(input.groupId);
    const normalCount = pages.filter((page) => !page.isInbox).length;
    if (normalCount >= NOTE_MAX_PAGES) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "Too many pages" });
    }
    const position = await nextPagePosition(input.groupId);
    const [row] = await db
      .insert(notePages)
      .values({
        groupId: input.groupId,
        name: input.name ?? `Page ${normalCount + 1}`,
        position,
      })
      .returning();
    return serializePage(row);
  }),

  renamePage: protectedProcedure.input(notePageRenameSchema).mutation(async ({ ctx, input }) => {
    const page = await requirePageOwned(ctx.session.user.id, input.id);
    if (page.isInbox) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "Inbox cannot be renamed" });
    }
    const [row] = await db
      .update(notePages)
      .set({ name: input.name, updatedAt: new Date() })
      .where(eq(notePages.id, input.id))
      .returning();
    return serializePage(row);
  }),

  removePage: protectedProcedure.input(notePageRemoveSchema).mutation(async ({ ctx, input }) => {
    const page = await requirePageOwned(ctx.session.user.id, input.id);
    if (page.isInbox) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "Inbox cannot be deleted" });
    }

    await db.delete(notePages).where(eq(notePages.id, input.id));

    const remaining = await listGroupPages(page.groupId);
    if (!remaining.some((entry) => !entry.isInbox)) {
      await db
        .insert(notePages)
        .values({
          id: firstPageId(page.groupId),
          groupId: page.groupId,
          name: "Page 1",
          position: 0,
          isInbox: false,
        })
        .onConflictDoNothing();
    }

    return { ok: true } as const;
  }),

  reorderPages: protectedProcedure.input(notePageReorderSchema).mutation(async ({ ctx, input }) => {
    await requireNotesGroup(ctx.session.user.id, input.groupId);
    const pages = (await listGroupPages(input.groupId)).filter((page) => !page.isInbox);
    if (pages.length !== input.ids.length || pages.some((page) => !input.ids.includes(page.id))) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "Invalid page order" });
    }
    for (let index = 0; index < input.ids.length; index += 1) {
      await db
        .update(notePages)
        .set({ position: index, updatedAt: new Date() })
        .where(eq(notePages.id, input.ids[index]));
    }
    return { ok: true } as const;
  }),

  listSections: protectedProcedure.input(noteSectionListSchema).query(async ({ ctx, input }) => {
    await requirePageOwned(ctx.session.user.id, input.pageId);
    const rows = await db
      .select()
      .from(notes)
      .where(eq(notes.pageId, input.pageId))
      .orderBy(asc(notes.position), asc(notes.createdAt));
    return rows.map(serializeSection);
  }),

  createSection: protectedProcedure
    .input(noteSectionCreateSchema)
    .mutation(async ({ ctx, input }) => {
      await requireNotesGroup(ctx.session.user.id, input.groupId);
      const page = await requirePageOwned(ctx.session.user.id, input.pageId);
      if (page.groupId !== input.groupId) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Page not found" });
      }

      const [count] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(notes)
        .where(eq(notes.pageId, input.pageId));
      if ((count?.count ?? 0) >= NOTE_MAX_SECTIONS) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Too many sections" });
      }

      const [row] = await db
        .insert(notes)
        .values({
          pageId: input.pageId,
          position: await nextSectionPosition(input.pageId),
          content: { type: "doc", content: [{ type: "paragraph" }] },
          text: "",
        })
        .returning();
      return serializeSection(row);
    }),

  updateSection: protectedProcedure
    .input(noteSectionUpdateSchema)
    .mutation(async ({ ctx, input }) => {
      await requireSectionOwned(ctx.session.user.id, input.id);
      const [row] = await db
        .update(notes)
        .set({
          content: input.content as Record<string, unknown>,
          text: input.text,
          updatedAt: new Date(),
        })
        .where(eq(notes.id, input.id))
        .returning();
      return serializeSection(row);
    }),

  removeSection: protectedProcedure
    .input(noteSectionRemoveSchema)
    .mutation(async ({ ctx, input }) => {
      await requireSectionOwned(ctx.session.user.id, input.id);
      await db.delete(notes).where(eq(notes.id, input.id));
      return { ok: true } as const;
    }),

  reorderSections: protectedProcedure
    .input(noteSectionReorderSchema)
    .mutation(async ({ ctx, input }) => {
      await requirePageOwned(ctx.session.user.id, input.pageId);
      const rows = await db
        .select({ id: notes.id })
        .from(notes)
        .where(eq(notes.pageId, input.pageId));
      if (rows.length !== input.ids.length || rows.some((row) => !input.ids.includes(row.id))) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Invalid section order" });
      }
      for (let index = 0; index < input.ids.length; index += 1) {
        await db
          .update(notes)
          .set({ position: index, updatedAt: new Date() })
          .where(eq(notes.id, input.ids[index]));
      }
      return { ok: true } as const;
    }),

  moveSection: protectedProcedure.input(noteSectionMoveSchema).mutation(async ({ ctx, input }) => {
    const section = await requireSectionOwned(ctx.session.user.id, input.id);
    const targetPage = await requirePageOwned(ctx.session.user.id, input.pageId);
    const sourcePage = await requirePageOwned(ctx.session.user.id, section.pageId);

    if (targetPage.groupId !== sourcePage.groupId) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Cannot move sections between different Notes widgets",
      });
    }

    const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
    const updatedAt = new Date();

    if (section.pageId === input.pageId) {
      const rows = await db
        .select()
        .from(notes)
        .where(eq(notes.pageId, section.pageId))
        .orderBy(asc(notes.position), asc(notes.createdAt));
      const without = rows.filter((row) => row.id !== section.id);
      const index = clamp(input.position ?? without.length, 0, without.length);
      const ordered = [...without.slice(0, index), section, ...without.slice(index)];

      let updated = section;
      for (let position = 0; position < ordered.length; position += 1) {
        const row = ordered[position];
        if (row.id === section.id) {
          const [next] = await db
            .update(notes)
            .set({ position, updatedAt })
            .where(eq(notes.id, row.id))
            .returning();
          updated = next;
        } else if (row.position !== position) {
          await db.update(notes).set({ position, updatedAt }).where(eq(notes.id, row.id));
        }
      }
      return { note: serializeSection(updated), pageId: input.pageId };
    }

    const sourceRows = (
      await db
        .select()
        .from(notes)
        .where(eq(notes.pageId, section.pageId))
        .orderBy(asc(notes.position), asc(notes.createdAt))
    ).filter((row) => row.id !== section.id);
    const targetRows = await db
      .select()
      .from(notes)
      .where(eq(notes.pageId, input.pageId))
      .orderBy(asc(notes.position), asc(notes.createdAt));

    for (let position = 0; position < sourceRows.length; position += 1) {
      const row = sourceRows[position];
      if (row.position !== position) {
        await db.update(notes).set({ position, updatedAt }).where(eq(notes.id, row.id));
      }
    }

    const index = clamp(input.position ?? targetRows.length, 0, targetRows.length);
    const targetOrder = [...targetRows.slice(0, index), section, ...targetRows.slice(index)];

    let updated = section;
    for (let position = 0; position < targetOrder.length; position += 1) {
      const row = targetOrder[position];
      if (row.id === section.id) {
        const [next] = await db
          .update(notes)
          .set({ pageId: input.pageId, position, updatedAt })
          .where(eq(notes.id, row.id))
          .returning();
        updated = next;
      } else if (row.position !== position) {
        await db.update(notes).set({ position, updatedAt }).where(eq(notes.id, row.id));
      }
    }

    return { note: serializeSection(updated), pageId: input.pageId };
  }),

  receive: protectedProcedure.input(noteReceiveSchema).mutation(async ({ ctx, input }) => {
    await requireNotesGroup(ctx.session.user.id, input.groupId);

    let [inbox] = await db
      .select()
      .from(notePages)
      .where(and(eq(notePages.groupId, input.groupId), eq(notePages.isInbox, true)))
      .limit(1);

    if (!inbox) {
      await db
        .insert(notePages)
        .values({
          groupId: input.groupId,
          name: "Inbox",
          position: await nextPagePosition(input.groupId),
          isInbox: true,
        })
        .onConflictDoNothing();
      [inbox] = await db
        .select()
        .from(notePages)
        .where(and(eq(notePages.groupId, input.groupId), eq(notePages.isInbox, true)))
        .limit(1);
    }

    if (!inbox) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Could not resolve Inbox" });
    }

    const [count] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(notes)
      .where(eq(notes.pageId, inbox.id));
    if ((count?.count ?? 0) >= NOTE_MAX_SECTIONS) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "Inbox is full" });
    }

    const content = (input.content ?? textToDoc(input.text)) as Record<string, unknown>;
    const [row] = await db
      .insert(notes)
      .values({
        pageId: inbox.id,
        position: await nextSectionPosition(inbox.id),
        content,
        text: input.text,
        source: input.source ?? null,
        url: input.url ?? null,
      })
      .returning();

    return { note: serializeSection(row), inboxPageId: inbox.id };
  }),
});
