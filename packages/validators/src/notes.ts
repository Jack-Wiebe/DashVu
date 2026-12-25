import { z } from "zod";

export const NOTE_PAGE_NAME_MAX = 80;
export const NOTE_TEXT_MAX = 20_000;
export const NOTE_CONTENT_MAX_BYTES = 100_000;
export const NOTE_MAX_PAGES = 50;
export const NOTE_MAX_SECTIONS = 100;

export const notePageNameSchema = z.string().trim().min(1).max(NOTE_PAGE_NAME_MAX);

export const noteSourceSchema = z.string().trim().min(1).max(120);

export const httpUrlSchema = z
  .string()
  .trim()
  .max(2000)
  .url()
  .refine((value) => /^https?:\/\//i.test(value), "URL must use http or https");

/** TipTap JSON document, capped by serialized size. */
export const noteDocSchema = z
  .object({
    type: z.literal("doc"),
    content: z.array(z.unknown()).optional(),
  })
  .passthrough()
  .refine(
    (doc) => JSON.stringify(doc).length <= NOTE_CONTENT_MAX_BYTES,
    "Note content is too large"
  );

export type NoteDocInput = z.infer<typeof noteDocSchema>;

export const noteSectionTextSchema = z.string().max(NOTE_TEXT_MAX);

export const notePageListSchema = z.object({ groupId: z.string().min(1) });

export const notePageCreateSchema = z.object({
  groupId: z.string().min(1),
  name: notePageNameSchema.optional(),
});

export const notePageRenameSchema = z.object({
  id: z.string().min(1),
  name: notePageNameSchema,
});

export const notePageRemoveSchema = z.object({ id: z.string().min(1) });

export const notePageReorderSchema = z.object({
  groupId: z.string().min(1),
  ids: z.array(z.string().min(1)).min(1).max(NOTE_MAX_PAGES),
});

export const noteSectionListSchema = z.object({ pageId: z.string().min(1) });

export const noteSectionCreateSchema = z.object({
  groupId: z.string().min(1),
  pageId: z.string().min(1),
});

export const noteSectionUpdateSchema = z.object({
  id: z.string().min(1),
  content: noteDocSchema,
  text: noteSectionTextSchema,
});

export const noteSectionRemoveSchema = z.object({ id: z.string().min(1) });

export const noteSectionReorderSchema = z.object({
  pageId: z.string().min(1),
  ids: z.array(z.string().min(1)).min(1).max(NOTE_MAX_SECTIONS),
});

export const noteSectionMoveSchema = z.object({
  id: z.string().min(1),
  pageId: z.string().min(1),
  position: z.number().int().min(0).max(NOTE_MAX_SECTIONS).optional(),
});

/** Incoming share into a Notes instance: always lands in the Inbox page. */
export const noteReceiveSchema = z.object({
  groupId: z.string().min(1),
  text: z.string().trim().min(1).max(NOTE_TEXT_MAX),
  content: noteDocSchema.optional(),
  source: noteSourceSchema.optional(),
  url: httpUrlSchema.optional(),
});

/** Transfer payload shared by the send-to framework (see `@dashvu/core` capabilities). */
export const transferPayloadKindSchema = z.enum(["note", "link"]);

export const transferPayloadSchema = z.object({
  kind: transferPayloadKindSchema,
  title: z.string().trim().min(1).max(200).optional(),
  text: z.string().trim().min(1).max(NOTE_TEXT_MAX).optional(),
  content: noteDocSchema.optional(),
  url: httpUrlSchema.optional(),
  source: z.string().trim().min(1).max(120).optional(),
});
