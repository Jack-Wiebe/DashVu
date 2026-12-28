/**
 * Pure helpers for the Notes widget's rich-text documents (TipTap JSON) and
 * sharing. Kept framework-free so both the editor UI and receiver adapters can
 * use the same conversion/parsing logic.
 */

export interface NoteDocNode {
  type?: string;
  attrs?: Record<string, unknown>;
  content?: NoteDocNode[];
  text?: string;
  marks?: Array<{ type?: string; attrs?: Record<string, unknown> }>;
}

export interface NoteDoc {
  type: "doc";
  content?: NoteDocNode[];
  [key: string]: unknown;
}

export const EMPTY_NOTE_DOC: NoteDoc = Object.freeze({
  type: "doc",
  content: [{ type: "paragraph" }],
});

const LIST_TYPES = new Set(["bulletList", "orderedList", "taskList"]);
const LIST_ITEM_TYPES = new Set(["listItem", "taskItem"]);

function isListNode(type: string | undefined): boolean {
  return Boolean(type && LIST_TYPES.has(type));
}

function isListItem(type: string | undefined): boolean {
  return Boolean(type && LIST_ITEM_TYPES.has(type));
}

/** Wraps plain text into a paragraph-per-line document. */
export function textToDoc(text: string): NoteDoc {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  return {
    type: "doc",
    content: lines.map((line) =>
      line.length > 0
        ? ({ type: "paragraph", content: [{ type: "text", text: line }] } as NoteDocNode)
        : ({ type: "paragraph" } as NoteDocNode)
    ),
  };
}

function inlineText(node: NoteDocNode): string {
  if (node.type === "text") return node.text ?? "";
  if (node.type === "hardBreak") return "\n";
  if (node.type === "image") return "";
  return (node.content ?? []).map(inlineText).join("");
}

function listItemOwnText(item: NoteDocNode): string {
  const parts: string[] = [];
  for (const child of item.content ?? []) {
    if (isListNode(child.type)) continue;
    const text = blockText(child).trim();
    if (text) parts.push(text);
  }
  return parts.join(" ");
}

function blockText(node: NoteDocNode): string {
  switch (node.type) {
    case "text":
      return node.text ?? "";
    case "hardBreak":
      return "\n";
    case "paragraph":
    case "heading":
    case "codeBlock":
      return inlineText(node);
    case "bulletList":
    case "orderedList":
    case "taskList":
      return (node.content ?? []).map((item) => blockText(item)).join("\n");
    case "listItem":
    case "taskItem": {
      const parts: string[] = [];
      for (const child of node.content ?? []) {
        const text = isListNode(child.type) ? blockText(child) : blockText(child);
        if (text.trim()) parts.push(text);
      }
      return parts.join("\n");
    }
    case "blockquote":
    case "doc":
      return (node.content ?? [])
        .map((child) => blockText(child))
        .filter((part) => part.trim().length > 0)
        .join("\n");
    case "horizontalRule":
      return "";
    default:
      if (node.content) {
        return node.content
          .map((child) => blockText(child))
          .filter((part) => part.trim().length > 0)
          .join("\n");
      }
      return inlineText(node);
  }
}

/** Plain-text rendering of a note document (used for fallbacks/limits/search). */
export function docToText(doc: NoteDoc | null | undefined): string {
  if (!doc || !Array.isArray(doc.content)) return "";
  return doc.content
    .map((node) => blockText(node))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function collectListItems(node: NoteDocNode, out: string[]): void {
  if (isListNode(node.type)) {
    for (const item of node.content ?? []) {
      if (isListItem(item.type)) {
        const own = listItemOwnText(item);
        if (own) out.push(own);
        for (const child of item.content ?? []) {
          if (isListNode(child.type)) collectListItems(child, out);
          else if (child.content?.length) collectListItems(child, out);
        }
      } else {
        collectListItems(item, out);
      }
    }
    return;
  }
  for (const child of node.content ?? []) collectListItems(child, out);
}

/**
 * Extracts every bullet/ordered/task list item in document order. Nested items
 * are flattened into separate entries, with each parent preceding its children.
 */
export function extractListItems(doc: NoteDoc | null | undefined): string[] {
  const out: string[] = [];
  if (!doc) return out;
  for (const node of doc.content ?? []) collectListItems(node, out);
  return out;
}

/** Combines several section documents into one document (tab share). */
export function combineNoteDocs(docs: ReadonlyArray<NoteDoc | null | undefined>): NoteDoc {
  const content: NoteDocNode[] = [];
  for (const doc of docs) {
    if (doc?.content?.length) content.push(...doc.content);
  }
  return { type: "doc", content: content.length > 0 ? content : [{ type: "paragraph" }] };
}

export function byteLengthOf(value: unknown): number {
  return JSON.stringify(value ?? null).length;
}

export interface SlashCommandLike {
  label: string;
  keywords?: readonly string[];
}

/**
 * Returns the query after a leading `/` when the current block is a slash
 * command. Returns null when the text is regular content.
 */
export function slashQueryFromBlockText(text: string): string | null {
  if (!text.startsWith("/") || text.includes("\n")) return null;
  return text.slice(1);
}

export function filterSlashCommands<T extends SlashCommandLike>(
  commands: readonly T[],
  query: string
): T[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [...commands];
  return commands.filter((command) => {
    const haystack = [command.label, ...(command.keywords ?? [])].join(" ").toLowerCase();
    return haystack.includes(normalized);
  });
}
