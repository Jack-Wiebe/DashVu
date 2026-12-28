import { describe, expect, it } from "vitest";

import {
  byteLengthOf,
  combineNoteDocs,
  docToText,
  extractListItems,
  filterSlashCommands,
  slashQueryFromBlockText,
  textToDoc,
  type NoteDoc,
} from "./notes";

describe("textToDoc / docToText", () => {
  it("round-trips plain text with blank lines", () => {
    const doc = textToDoc("Line one\n\nLine two");
    expect(doc.content).toHaveLength(3);
    expect(docToText(doc)).toBe("Line one\n\nLine two");
  });

  it("renders headings, lists, quotes and code to plain text", () => {
    const doc: NoteDoc = {
      type: "doc",
      content: [
        { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Title" }] },
        {
          type: "bulletList",
          content: [
            {
              type: "listItem",
              content: [{ type: "paragraph", content: [{ type: "text", text: "One" }] }],
            },
            {
              type: "listItem",
              content: [{ type: "paragraph", content: [{ type: "text", text: "Two" }] }],
            },
          ],
        },
        {
          type: "blockquote",
          content: [{ type: "paragraph", content: [{ type: "text", text: "Quoted" }] }],
        },
        { type: "codeBlock", content: [{ type: "text", text: "const x = 1;" }] },
      ],
    };

    expect(docToText(doc)).toBe("Title\nOne\nTwo\nQuoted\nconst x = 1;");
    expect(byteLengthOf(doc)).toBeGreaterThan(0);
  });
});

describe("extractListItems", () => {
  it("flattens nested list items and ignores paragraphs", () => {
    const doc: NoteDoc = {
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "Intro" }] },
        {
          type: "orderedList",
          attrs: { start: 1 },
          content: [
            {
              type: "listItem",
              content: [
                { type: "paragraph", content: [{ type: "text", text: "First" }] },
                {
                  type: "bulletList",
                  content: [
                    {
                      type: "listItem",
                      content: [{ type: "paragraph", content: [{ type: "text", text: "Nested" }] }],
                    },
                  ],
                },
              ],
            },
            {
              type: "listItem",
              content: [
                {
                  type: "paragraph",
                  content: [
                    { type: "text", text: "Second " },
                    { type: "text", text: "item" },
                  ],
                },
              ],
            },
          ],
        },
      ],
    };

    expect(extractListItems(doc)).toEqual(["First", "Nested", "Second item"]);
  });
});

describe("combineNoteDocs", () => {
  it("concatenates section blocks and falls back to an empty paragraph", () => {
    expect(combineNoteDocs([textToDoc("A"), null, textToDoc("B")]).content).toHaveLength(2);
    expect(combineNoteDocs([])).toEqual({ type: "doc", content: [{ type: "paragraph" }] });
  });
});

describe("slash helpers", () => {
  const commands = [
    { id: "h1", label: "Heading 1", keywords: ["title", "h1"] },
    { id: "bullet", label: "Bullet list", keywords: ["ul", "list"] },
    { id: "quote", label: "Blockquote", keywords: ["quote"] },
  ];

  it("detects slash queries only at the start of a block", () => {
    expect(slashQueryFromBlockText("/")).toBe("");
    expect(slashQueryFromBlockText("/head")).toBe("head");
    expect(slashQueryFromBlockText("/heading 1")).toBe("heading 1");
    expect(slashQueryFromBlockText("not /slash")).toBeNull();
    expect(slashQueryFromBlockText("/a\nb")).toBeNull();
  });

  it("filters commands by label and keywords", () => {
    expect(filterSlashCommands(commands, "")).toHaveLength(3);
    expect(filterSlashCommands(commands, "head").map((c) => c.id)).toEqual(["h1"]);
    expect(filterSlashCommands(commands, "quote").map((c) => c.id)).toEqual(["quote"]);
    expect(filterSlashCommands(commands, "zzz")).toEqual([]);
  });
});
