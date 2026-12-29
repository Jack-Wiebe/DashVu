/**
 * Shared "send to" contract: payload shape, receiver capabilities, target
 * resolution and payload builders used by the send-to menu. Pure so it can be
 * unit-tested; the actual writes go through each receiver's own mutations.
 *
 * A share is always one rich `note` payload (TipTap doc + plain-text fallback
 * + metadata). Each receiver adapts it: Notes stores the section (in its Inbox
 * page); Planner parses list items into individual todos, falling back to one
 * todo from the plain text.
 */

import type { DictionaryEntry } from "./dictionary";
import { combineNoteDocs, docToText, extractListItems, textToDoc, type NoteDoc } from "./notes";

export type TransferPayloadKind = "note" | "link";

export interface TransferPayload {
  kind: TransferPayloadKind;
  title?: string;
  text?: string;
  /** TipTap JSON document for rich note payloads. */
  content?: NoteDoc;
  url?: string;
  /** Display caption for external sources (Dictionary, Fun Pack); omitted for Notes→Notes shares. */
  source?: string;
}

export const TRANSFER_LIMITS = {
  title: 200,
  text: 20000,
  source: 120,
  plannerTodo: 500,
  plannerItems: 50,
  noteContentBytes: 100_000,
} as const;

/** Widget kinds that accept a payload kind (opt-in receivers). */
export const TRANSFER_RECEIVER_CAPABILITIES: Record<string, readonly TransferPayloadKind[]> = {
  planner: ["note"],
  notes: ["note"],
  bookmarks: ["link"],
};

export const TRANSFER_KIND_LABELS: Record<string, string> = {
  planner: "Planner",
  notes: "Notes",
  bookmarks: "Bookmarks",
};

export function truncateText(text: string, max: number): string {
  const trimmed = text.trim();
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
}

export interface TransferWidgetRef {
  id: string;
  kind: string;
  title?: string | null;
  groupId?: string | null;
}

export interface TransferTarget {
  widgetId: string;
  groupId: string;
  kind: string;
  label: string;
}

export interface ResolveTransferTargetsOptions {
  excludeGroupId?: string | null;
}

/**
 * Finds receiver instances for a payload on the current dashboard. Placements
 * sharing one instance are deduped by group; labels are instance names, with
 * a kind suffix when two targets would collide.
 */
export function resolveTransferTargets(
  widgets: readonly TransferWidgetRef[],
  payloadKind: TransferPayloadKind,
  options: ResolveTransferTargetsOptions = {}
): TransferTarget[] {
  const capable = new Set(
    Object.entries(TRANSFER_RECEIVER_CAPABILITIES)
      .filter(([, kinds]) => kinds.includes(payloadKind))
      .map(([kind]) => kind)
  );

  const byGroup = new Map<string, TransferTarget>();
  for (const widget of widgets) {
    if (!widget.groupId || !capable.has(widget.kind)) continue;
    if (options.excludeGroupId && widget.groupId === options.excludeGroupId) continue;
    if (byGroup.has(widget.groupId)) continue;
    byGroup.set(widget.groupId, {
      widgetId: widget.id,
      groupId: widget.groupId,
      kind: widget.kind,
      label: widget.title?.trim() || TRANSFER_KIND_LABELS[widget.kind] || widget.kind,
    });
  }

  const targets = [...byGroup.values()];
  const labelCounts = new Map<string, number>();
  for (const target of targets) {
    labelCounts.set(target.label, (labelCounts.get(target.label) ?? 0) + 1);
  }

  return targets.map((target) =>
    (labelCounts.get(target.label) ?? 0) > 1
      ? {
          ...target,
          label: `${target.label} (${TRANSFER_KIND_LABELS[target.kind] ?? target.kind})`,
        }
      : target
  );
}

/**
 * Adapts a note payload for Planner: list items become individual todos (capped);
 * otherwise the plain text (or title) becomes one truncated todo.
 */
export function buildPlannerTodoTexts(payload: TransferPayload): string[] {
  if (payload.content) {
    const listItems = extractListItems(payload.content)
      .map((item) => truncateText(item, TRANSFER_LIMITS.plannerTodo))
      .filter(Boolean);
    if (listItems.length > 0) return listItems.slice(0, TRANSFER_LIMITS.plannerItems);
  }

  const fallback = truncateText(
    payload.text || docToText(payload.content) || payload.title || "",
    TRANSFER_LIMITS.plannerTodo
  );
  return fallback ? [fallback] : [];
}

export function buildDictionaryNotePayload(entry: DictionaryEntry): TransferPayload {
  const lines: string[] = [];
  let number = 1;
  for (const meaning of entry.meanings) {
    for (const definition of meaning.definitions) {
      lines.push(`${number}. ${definition.definition}`);
      number += 1;
    }
  }

  const text = truncateText(lines.join("\n"), TRANSFER_LIMITS.text);
  const partOfSpeech = entry.meanings[0]?.partOfSpeech;
  return {
    kind: "note",
    title: truncateText(
      partOfSpeech ? `${entry.word} (${partOfSpeech})` : entry.word,
      TRANSFER_LIMITS.title
    ),
    text,
    content: textToDoc(text),
    source: truncateText(`Dictionary · ${entry.word}`, TRANSFER_LIMITS.source),
  };
}

export function buildFunPackNotePayload(input: {
  packLabel: string;
  text: string;
  attribution?: string | null;
  url?: string | null;
}): TransferPayload {
  const sourceParts = ["Fun Pack", input.packLabel, input.attribution].filter(
    (part): part is string => Boolean(part)
  );
  const text = truncateText(input.text, TRANSFER_LIMITS.text);

  return {
    kind: "note",
    text,
    content: textToDoc(text),
    url: input.url ?? undefined,
    source: truncateText(sourceParts.join(" · "), TRANSFER_LIMITS.source),
  };
}

export function buildNoteSectionPayload(input: {
  pageName?: string;
  content: NoteDoc;
  text: string;
}): TransferPayload {
  const text = truncateText(input.text || docToText(input.content), TRANSFER_LIMITS.text);
  return {
    kind: "note",
    title: input.pageName ? truncateText(input.pageName, TRANSFER_LIMITS.title) : undefined,
    text,
    content: input.content,
  };
}

export function buildNoteTabPayload(input: {
  pageName?: string;
  docs: ReadonlyArray<NoteDoc | null | undefined>;
  texts: readonly string[];
}): TransferPayload {
  const content = combineNoteDocs(input.docs);
  const text = truncateText(
    input.texts
      .map((part) => part.trim())
      .filter(Boolean)
      .join("\n\n") || docToText(content),
    TRANSFER_LIMITS.text
  );
  return {
    kind: "note",
    title: input.pageName ? truncateText(input.pageName, TRANSFER_LIMITS.title) : undefined,
    text,
    content,
  };
}
