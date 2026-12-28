import { describe, expect, it } from "vitest";

import { gameGetSchema, gameListSchema, gameSaveSchema } from "./game";

describe("game schemas", () => {
  it("require a groupId, game and key", () => {
    expect(gameGetSchema.parse({ groupId: "g-1", game: "wordGame", key: "2026-12-15" })).toEqual({
      groupId: "g-1",
      game: "wordGame",
      key: "2026-12-15",
    });
    expect(() => gameGetSchema.parse({ game: "wordGame", key: "k" })).toThrow();
    expect(() => gameGetSchema.parse({ groupId: "", game: "wordGame", key: "k" })).toThrow();
    expect(() => gameGetSchema.parse({ groupId: "g", game: "nope", key: "k" })).toThrow();
  });

  it("bounds save data size", () => {
    expect(
      gameSaveSchema.parse({ groupId: "g", game: "trivia", key: "d", data: { score: 3 } }).data
    ).toEqual({ score: 3 });

    expect(() =>
      gameSaveSchema.parse({
        groupId: "g",
        game: "trivia",
        key: "d",
        data: { blob: "x".repeat(20_001) },
      })
    ).toThrow();
  });

  it("defaults and bounds the list limit", () => {
    expect(gameListSchema.parse({ groupId: "g", game: "nonogram" }).limit).toBe(120);
    expect(() => gameListSchema.parse({ groupId: "g", game: "nonogram", limit: 401 })).toThrow();
  });
});
