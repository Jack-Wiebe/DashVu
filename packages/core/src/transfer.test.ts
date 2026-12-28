import { describe, expect, it } from "vitest";

import { textToDoc } from "./notes";
import {
  buildDictionaryNotePayload,
  buildFunPackNotePayload,
  buildNoteSectionPayload,
  buildNoteTabPayload,
  buildPlannerTodoTexts,
  resolveTransferTargets,
  truncateText,
  TRANSFER_LIMITS,
  type TransferWidgetRef,
} from "./transfer";

describe("truncateText", () => {
  it("leaves short text alone and ellipsizes longs", () => {
    expect(truncateText("  short  ", 10)).toBe("short");
    expect(truncateText("abcdefghij", 5)).toBe("abcd…");
    expect(truncateText("abcdefghij", 5).length).toBeLessThanOrEqual(5);
  });
});

describe("resolveTransferTargets", () => {
  const widgets: TransferWidgetRef[] = [
    { id: "w-planner", kind: "planner", title: "Today", groupId: "g-planner" },
    { id: "w-notes", kind: "notes", title: "Ideas", groupId: "g-notes" },
    { id: "w-notes-dup", kind: "notes", title: "Ideas copy", groupId: "g-notes" },
    { id: "w-notes2", kind: "notes", title: "Scratch", groupId: "g-notes-2" },
    { id: "w-pending", kind: "notes", title: "Pending", groupId: undefined },
    { id: "w-map", kind: "map", title: "Map", groupId: "g-map" },
  ];

  it("returns every note receiver (planner and notes) for note payloads", () => {
    expect(resolveTransferTargets(widgets, "note").map((target) => target.groupId)).toEqual([
      "g-planner",
      "g-notes",
      "g-notes-2",
    ]);
    expect(resolveTransferTargets(widgets, "link")).toEqual([]);
  });

  it("can exclude the originating instance", () => {
    expect(
      resolveTransferTargets(widgets, "note", { excludeGroupId: "g-notes" }).map(
        (target) => target.groupId
      )
    ).toEqual(["g-planner", "g-notes-2"]);
  });

  it("dedupes placements of the same instance by group", () => {
    const targets = resolveTransferTargets(widgets, "note", { excludeGroupId: "g-planner" });
    expect(targets).toHaveLength(2);
    expect(targets[0]).toEqual({
      widgetId: "w-notes",
      groupId: "g-notes",
      kind: "notes",
      label: "Ideas",
    });
  });

  it("falls back to the kind label and disambiguates duplicate labels", () => {
    const unnamed = resolveTransferTargets(
      [{ id: "w1", kind: "notes", title: "", groupId: "g1" }],
      "note"
    );
    expect(unnamed[0].label).toBe("Notes");

    const collided = resolveTransferTargets(
      [
        { id: "w1", kind: "notes", title: "Same", groupId: "g1" },
        { id: "w2", kind: "notes", title: "Same", groupId: "g2" },
      ],
      "note"
    );
    expect(collided.map((target) => target.label)).toEqual(["Same (Notes)", "Same (Notes)"]);
  });
});

describe("buildPlannerTodoTexts", () => {
  it("extracts list items as individual truncated todos", () => {
    const payload = buildNoteSectionPayload({
      pageName: "Shopping",
      content: {
        type: "doc",
        content: [
          { type: "paragraph", content: [{ type: "text", text: "Ignore me" }] },
          {
            type: "bulletList",
            content: [
              {
                type: "listItem",
                content: [{ type: "paragraph", content: [{ type: "text", text: "Milk" }] }],
              },
              {
                type: "listItem",
                content: [
                  { type: "paragraph", content: [{ type: "text", text: "Bread" }] },
                  {
                    type: "orderedList",
                    content: [
                      {
                        type: "listItem",
                        content: [
                          { type: "paragraph", content: [{ type: "text", text: "Sourdough" }] },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
      text: "Ignore me\nMilk\nBread\nSourdough",
    });

    expect(buildPlannerTodoTexts(payload)).toEqual(["Milk", "Bread", "Sourdough"]);
  });

  it("falls back to a single truncated todo when there is no list", () => {
    const long = "x".repeat(TRANSFER_LIMITS.plannerTodo + 50);
    expect(buildPlannerTodoTexts({ kind: "note", text: long, source: "Dictionary" })).toEqual([
      `${"x".repeat(TRANSFER_LIMITS.plannerTodo - 1)}…`,
    ]);
    expect(buildPlannerTodoTexts({ kind: "note", title: "Just a title", source: "Test" })).toEqual([
      "Just a title",
    ]);
    expect(buildPlannerTodoTexts({ kind: "note", source: "Test" })).toEqual([]);
  });

  it("caps extracted list items", () => {
    const items = Array.from({ length: TRANSFER_LIMITS.plannerItems + 5 }, (_, index) => ({
      type: "listItem",
      content: [{ type: "paragraph", content: [{ type: "text", text: `Item ${index + 1}` }] }],
    }));
    const payload = buildNoteSectionPayload({
      pageName: "Long",
      content: { type: "doc", content: [{ type: "orderedList", content: items }] },
      text: "items",
    });
    expect(buildPlannerTodoTexts(payload)).toHaveLength(TRANSFER_LIMITS.plannerItems);
  });
});

describe("payload builders", () => {
  it("builds dictionary note payloads with all definitions numbered and a rich doc", () => {
    const payload = buildDictionaryNotePayload({
      word: "serendipity",
      phonetic: null,
      audio: null,
      meanings: [
        {
          partOfSpeech: "noun",
          definitions: [
            {
              definition: "finding good things by chance",
              example: null,
              synonyms: [],
              antonyms: [],
            },
            {
              definition: "an aptitude for lucky discoveries",
              example: null,
              synonyms: [],
              antonyms: [],
            },
          ],
        },
        {
          partOfSpeech: "verb",
          definitions: [
            { definition: "to discover by accident", example: null, synonyms: [], antonyms: [] },
          ],
        },
      ],
    });

    expect(payload).toEqual({
      kind: "note",
      title: "serendipity (noun)",
      text: "1. finding good things by chance\n2. an aptitude for lucky discoveries\n3. to discover by accident",
      content: textToDoc(
        "1. finding good things by chance\n2. an aptitude for lucky discoveries\n3. to discover by accident"
      ),
      source: "Dictionary · serendipity",
    });
  });

  it("caps dictionary definitions at the note text limit", () => {
    const payload = buildDictionaryNotePayload({
      word: "word",
      phonetic: null,
      audio: null,
      meanings: [
        {
          partOfSpeech: "noun",
          definitions: Array.from({ length: 40 }, () => ({
            definition: "a very long definition ".repeat(10),
            example: null,
            synonyms: [],
            antonyms: [],
          })),
        },
      ],
    });

    expect(payload.text?.length).toBeLessThanOrEqual(TRANSFER_LIMITS.text);
  });

  it("builds a fun pack note payload with attribution, url and rich doc", () => {
    const payload = buildFunPackNotePayload({
      packLabel: "Quote",
      text: "  Stay hungry.  ",
      attribution: "Steve Jobs",
      url: "https://zenquotes.io/",
    });

    expect(payload).toEqual({
      kind: "note",
      text: "Stay hungry.",
      content: textToDoc("Stay hungry."),
      url: "https://zenquotes.io/",
      source: "Fun Pack · Quote · Steve Jobs",
    });
  });

  it("caps the fun pack source at the source limit", () => {
    const payload = buildFunPackNotePayload({
      packLabel: "Quote",
      text: "hi",
      attribution: "a".repeat(200),
    });

    expect(payload.source?.length).toBeLessThanOrEqual(TRANSFER_LIMITS.source);
    expect(payload.url).toBeUndefined();
  });

  it("builds section and tab payloads without a source caption", () => {
    const section = buildNoteSectionPayload({
      pageName: "Ideas",
      content: textToDoc("Hello"),
      text: "Hello",
    });
    expect(section).toEqual({
      kind: "note",
      title: "Ideas",
      text: "Hello",
      content: textToDoc("Hello"),
    });
    expect(section.source).toBeUndefined();

    const tab = buildNoteTabPayload({
      pageName: "Ideas",
      docs: [textToDoc("One"), textToDoc("Two")],
      texts: ["One", "Two"],
    });
    expect(tab.text).toBe("One\n\nTwo");
    expect(tab.content?.content).toEqual(
      textToDoc("One").content!.concat(textToDoc("Two").content!)
    );
  });
});
