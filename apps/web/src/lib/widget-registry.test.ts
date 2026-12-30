/** @vitest-environment jsdom */
import { describe, expect, it } from "vitest";

import { WIDGET_KINDS, WIDGET_REGISTRY, createWidget } from "./widget-registry";

describe("createWidget", () => {
  it("starts every widget kind at 1w1h", () => {
    for (const kind of WIDGET_KINDS) {
      const widget = createWidget(kind);

      expect(widget.kind).toBe(kind);
      expect(widget.title).toBe(WIDGET_REGISTRY[kind].defaultTitle);
      expect(widget.settings).toBeNull();
      expect(widget.size).toBe("1w1h");
      expect(widget.id).toEqual(expect.any(String));
    }
  });

  it("assigns distinct ids to each created widget", () => {
    const first = createWidget("calendar");
    const second = createWidget("calendar");

    expect(first.id).not.toBe(second.id);
  });
});
