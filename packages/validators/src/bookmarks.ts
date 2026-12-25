import { z } from "zod";

import { httpUrlSchema } from "./notes";

export const bookmarkTitleSchema = z.string().trim().min(1).max(200);

export const bookmarkCreateSchema = z.object({
  groupId: z.string().min(1),
  url: httpUrlSchema,
  title: bookmarkTitleSchema.optional(),
});

export const bookmarkUpdateSchema = z
  .object({
    id: z.string().min(1),
    title: bookmarkTitleSchema.optional(),
    url: httpUrlSchema.optional(),
  })
  .refine((value) => value.title !== undefined || value.url !== undefined, {
    message: "Provide a title or url to update",
  });

export const bookmarkRemoveSchema = z.object({ id: z.string().min(1) });

export const bookmarkListSchema = z.object({ groupId: z.string().min(1) });

export const bookmarkReorderSchema = z.object({
  groupId: z.string().min(1),
  ids: z.array(z.string().min(1)).max(200),
});
