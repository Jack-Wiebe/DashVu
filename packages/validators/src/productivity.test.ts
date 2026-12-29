import { describe, expect, it } from "vitest";

import {
  bookmarkCreateSchema,
  bookmarkUpdateSchema,
  habitCheckinToggleSchema,
  habitCreateSchema,
  habitsSettingsSchema,
  noteDocSchema,
  notePageCreateSchema,
  noteSectionMoveSchema,
  noteSectionTextSchema,
  noteSectionUpdateSchema,
  noteReceiveSchema,
  transferPayloadSchema,
} from "./index";
import {
  countdownSettingsSchema,
  focusTimerSettingsSchema,
  worldClockSettingsSchema,
} from "./productivity";

describe("note schemas", () => {
  it("accepts a received rich section with optional source and http(s) url", () => {
    expect(
      noteReceiveSchema.parse({
        groupId: "g-1",
        text: "hello",
        content: { type: "doc", content: [{ type: "paragraph" }] },
        source: "Dictionary · serendipity",
        url: "https://example.com/word",
      })
    ).toEqual({
      groupId: "g-1",
      text: "hello",
      content: { type: "doc", content: [{ type: "paragraph" }] },
      source: "Dictionary · serendipity",
      url: "https://example.com/word",
    });
  });

  it("rejects blank/huge text, oversized docs, non-http urls and blank page names", () => {
    expect(() => noteReceiveSchema.parse({ groupId: "g", text: "   " })).toThrow();
    expect(() => noteSectionTextSchema.parse("x".repeat(20_001))).toThrow();
    expect(() => noteDocSchema.parse({ type: "doc", content: ["x".repeat(100_001)] })).toThrow();
    expect(() => noteDocSchema.parse({ type: "paragraph" })).toThrow();
    expect(() =>
      noteReceiveSchema.parse({ groupId: "g", text: "ok", url: "javascript:alert(1)" })
    ).toThrow();
    expect(() =>
      noteReceiveSchema.parse({ groupId: "g", text: "ok", url: "ftp://example.com" })
    ).toThrow();
    expect(() => notePageCreateSchema.parse({ groupId: "g", name: "   " })).toThrow();
    expect(
      noteSectionUpdateSchema.parse({
        id: "s",
        text: "",
        content: { type: "doc", content: [] },
      }).text
    ).toBe("");
    expect(noteSectionMoveSchema.parse({ id: "s", pageId: "p", position: 1 }).position).toBe(1);
    expect(() => noteSectionMoveSchema.parse({ id: "s", pageId: "p", position: -1 })).toThrow();
  });
});

describe("transfer payload", () => {
  it("accepts note and link payloads with optional content and source", () => {
    expect(
      transferPayloadSchema.parse({
        kind: "note",
        title: "serendipity",
        text: "1. finding things by chance",
        content: { type: "doc", content: [{ type: "paragraph" }] },
        source: "Dictionary · serendipity",
      }).kind
    ).toBe("note");
    expect(
      transferPayloadSchema.parse({ kind: "note", text: "shared note" }).source
    ).toBeUndefined();
    expect(
      transferPayloadSchema.parse({
        kind: "link",
        title: "Article",
        url: "https://example.com",
        source: "Feeds",
      }).url
    ).toBe("https://example.com");
  });

  it("rejects unknown kinds, blank source and unsafe urls", () => {
    expect(() => transferPayloadSchema.parse({ kind: "wat", source: "x" })).toThrow();
    expect(() => transferPayloadSchema.parse({ kind: "todo", source: "x" })).toThrow();
    expect(() => transferPayloadSchema.parse({ kind: "note", source: "  " })).toThrow();
    expect(() =>
      transferPayloadSchema.parse({ kind: "link", source: "x", url: "data:text/html,hi" })
    ).toThrow();
  });
});

describe("habit schemas", () => {
  it("requires a weekly target only for weekly cadence", () => {
    expect(habitCreateSchema.parse({ name: "Read", cadence: "daily" })).toEqual({
      name: "Read",
      cadence: "daily",
    });
    expect(
      habitCreateSchema.parse({ name: "Read", cadence: "daily", color: "#0ea5e9" }).color
    ).toBe("#0ea5e9");
    expect(() =>
      habitCreateSchema.parse({ name: "Read", cadence: "daily", color: "blue" })
    ).toThrow();
    expect(() => habitCreateSchema.parse({ name: "Read", cadence: "weekly" })).toThrow();
    expect(
      habitCreateSchema.parse({ name: "Gym", cadence: "weekly", targetPerWeek: 3 }).targetPerWeek
    ).toBe(3);
    expect(() =>
      habitCreateSchema.parse({ name: "Gym", cadence: "weekly", targetPerWeek: 8 })
    ).toThrow();
  });

  it("validates check-in dates and settings shape", () => {
    expect(habitCheckinToggleSchema.parse({ habitId: "h", date: "2026-12-15" }).date).toBe(
      "2026-12-15"
    );
    expect(() => habitCheckinToggleSchema.parse({ habitId: "h", date: "15/12/2026" })).toThrow();
    expect(habitsSettingsSchema.parse({ habitIds: ["a", "b"] })).toEqual({ habitIds: ["a", "b"] });
    expect(habitsSettingsSchema.parse({})).toEqual({});
  });
});

describe("productivity settings schemas", () => {
  it("parses countdown, world clock and focus timer settings", () => {
    expect(
      countdownSettingsSchema.parse({
        items: [{ id: "1", label: "Trip", date: "2027-01-01" }],
      }).items
    ).toHaveLength(1);
    expect(() =>
      countdownSettingsSchema.parse({ items: [{ id: "1", label: "Trip", date: "soon" }] })
    ).toThrow();

    expect(worldClockSettingsSchema.parse({ cities: ["America/New_York"], hour12: false })).toEqual(
      { cities: ["America/New_York"], hour12: false }
    );

    expect(
      focusTimerSettingsSchema.parse({ workMin: 25, breakMin: 5, status: "running", endsAt: 123 })
    ).toEqual({ workMin: 25, breakMin: 5, status: "running", endsAt: 123 });
    expect(() => focusTimerSettingsSchema.parse({ workMin: 0 })).toThrow();
    expect(() => focusTimerSettingsSchema.parse({ status: "nope" })).toThrow();
  });
});

describe("bookmark schemas", () => {
  it("requires an http(s) url and a title or url to update", () => {
    expect(bookmarkCreateSchema.parse({ groupId: "g", url: "https://example.com/path" }).url).toBe(
      "https://example.com/path"
    );
    expect(() =>
      bookmarkCreateSchema.parse({ groupId: "g", url: "javascript:alert(1)" })
    ).toThrow();
    expect(bookmarkUpdateSchema.parse({ id: "b", title: "New" }).title).toBe("New");
    expect(() => bookmarkUpdateSchema.parse({ id: "b" })).toThrow();
  });
});
