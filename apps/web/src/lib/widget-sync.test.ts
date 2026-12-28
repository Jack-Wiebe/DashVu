import { describe, expect, it } from "vitest";

import { mergeServerWidgets } from "./widget-sync";

describe("mergeServerWidgets", () => {
  it("syncs groupId, title and settings for every matched widget", () => {
    const widgets = [
      {
        id: "w1",
        groupId: "g-old",
        title: "Old name",
        settings: { a: 1 },
        size: "1w1h",
      },
      { id: "w2", groupId: "g-pending", title: "Pending", settings: null, size: "2w1h" },
    ];
    const server = [
      { id: "w1", groupId: "g-new", title: "New name", settings: { b: 2 } },
      { id: "w-missing", groupId: "g-x", title: "Gone", settings: null },
    ];

    expect(mergeServerWidgets(widgets, server)).toEqual([
      { id: "w1", groupId: "g-new", title: "New name", settings: { b: 2 }, size: "1w1h" },
      { id: "w2", groupId: "g-pending", title: "Pending", settings: null, size: "2w1h" },
    ]);
  });
});
