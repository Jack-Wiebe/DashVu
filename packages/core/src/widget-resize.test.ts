import { describe, expect, it } from "vitest";

import {
  maxResizeWidth,
  resizeFromKey,
  resizeFromPointer,
  resizeOutlineFromPointer,
  resizePreviewSize,
  resizeStartColumn,
} from "./widget-resize";

const metrics = {
  startWidth: 1,
  startHeight: 1,
  cellWidth: 200,
  cellHeight: 384,
  gapX: 32,
  gapY: 32,
  maxWidth: 3,
  maxHeight: 6,
};

describe("resizeFromPointer", () => {
  it("snaps to the nearest cell as the pointer moves", () => {
    expect(resizeFromPointer(metrics, { x: 0, y: 0 })).toEqual({ width: 1, height: 1 });
    expect(resizeFromPointer(metrics, { x: 110, y: 200 })).toEqual({ width: 2, height: 2 });
    expect(resizeFromPointer(metrics, { x: 420, y: 1200 })).toEqual({ width: 3, height: 4 });
  });

  it("shrinks when dragging left/up and clamps to 1x1", () => {
    expect(
      resizeFromPointer({ ...metrics, startWidth: 2, startHeight: 3 }, { x: -250, y: -420 })
    ).toEqual({ width: 1, height: 2 });
    expect(resizeFromPointer(metrics, { x: -600, y: -900 })).toEqual({ width: 1, height: 1 });
  });

  it("clamps to the max width and height", () => {
    expect(
      resizeFromPointer({ ...metrics, maxWidth: 2, maxHeight: 4 }, { x: 900, y: 2000 })
    ).toEqual({ width: 2, height: 4 });
  });

  it("handles zero cell sizes without dividing by zero", () => {
    expect(resizeFromPointer({ ...metrics, cellWidth: 0, cellHeight: 0 }, { x: 1, y: 1 })).toEqual({
      width: 2,
      height: 2,
    });
  });
});

describe("resizeFromKey", () => {
  it("maps arrow keys to width and height changes", () => {
    expect(resizeFromKey({ width: 1, height: 1 }, "ArrowRight", 3, 6)).toEqual({
      width: 2,
      height: 1,
    });
    expect(resizeFromKey({ width: 2, height: 1 }, "ArrowLeft", 3, 6)).toEqual({
      width: 1,
      height: 1,
    });
    expect(resizeFromKey({ width: 1, height: 1 }, "ArrowUp", 3, 6)).toEqual({
      width: 1,
      height: 2,
    });
    expect(resizeFromKey({ width: 1, height: 2 }, "ArrowDown", 3, 6)).toEqual({
      width: 1,
      height: 1,
    });
  });

  it("clamps to the supplied limits", () => {
    expect(resizeFromKey({ width: 2, height: 4 }, "ArrowRight", 2, 4)).toEqual({
      width: 2,
      height: 4,
    });
    expect(resizeFromKey({ width: 1, height: 4 }, "ArrowUp", 2, 4)).toEqual({
      width: 1,
      height: 4,
    });
    expect(resizeFromKey({ width: 1, height: 1 }, "ArrowLeft", 2, 4)).toEqual({
      width: 1,
      height: 1,
    });
    expect(resizeFromKey({ width: 1, height: 1 }, "ArrowDown", 2, 4)).toEqual({
      width: 1,
      height: 1,
    });
  });

  it("ignores unrelated keys", () => {
    expect(resizeFromKey({ width: 1, height: 1 }, "Enter", 3, 6)).toBeNull();
  });
});

describe("resizePreviewSize", () => {
  it("computes the snapped outline dimensions including gaps", () => {
    expect(resizePreviewSize(metrics, { width: 1, height: 1 })).toEqual({
      width: 168,
      height: 352,
    });
    expect(resizePreviewSize(metrics, { width: 3, height: 2 })).toEqual({
      width: 568,
      height: 736,
    });
  });
});

describe("resizeOutlineFromPointer", () => {
  it("tracks pointer delta continuously in pixels around the snapped target", () => {
    expect(resizeOutlineFromPointer(metrics, { x: 0, y: 0 })).toEqual({
      widthPx: 168,
      heightPx: 352,
      snapped: true,
      target: { width: 1, height: 1 },
    });
    expect(resizeOutlineFromPointer(metrics, { x: 40, y: 20 })).toEqual({
      widthPx: 208,
      heightPx: 372,
      snapped: false,
      target: { width: 1, height: 1 },
    });
  });

  it("emphasizes near snapped grid sizes and relaxes between them", () => {
    expect(resizeOutlineFromPointer(metrics, { x: 190, y: 0 })).toEqual({
      widthPx: 358,
      heightPx: 352,
      snapped: true,
      target: { width: 2, height: 1 },
    });
    expect(resizeOutlineFromPointer(metrics, { x: 170, y: 0 })).toEqual({
      widthPx: 338,
      heightPx: 352,
      snapped: false,
      target: { width: 2, height: 1 },
    });
  });

  it("clamps smooth dimensions to the min and max grid bounds", () => {
    expect(
      resizeOutlineFromPointer({ ...metrics, maxWidth: 2, maxHeight: 4 }, { x: 900, y: 5000 })
    ).toEqual({
      widthPx: 368,
      heightPx: 1504,
      snapped: true,
      target: { width: 2, height: 4 },
    });
    expect(
      resizeOutlineFromPointer(
        { ...metrics, startWidth: 2, startHeight: 3 },
        { x: -1000, y: -1000 }
      )
    ).toEqual({
      widthPx: 168,
      heightPx: 352,
      snapped: true,
      target: { width: 1, height: 1 },
    });
  });
});

describe("maxResizeWidth", () => {
  it("limits width to the remaining columns from the current placement", () => {
    expect(maxResizeWidth(3, 0, 3)).toBe(3);
    expect(maxResizeWidth(3, 1, 3)).toBe(2);
    expect(maxResizeWidth(3, 2, 3)).toBe(1);
    expect(maxResizeWidth(2, 0, 3)).toBe(2);
    expect(maxResizeWidth(1, 0, 3)).toBe(1);
  });

  it("never drops below 1 or exceeds the widget limit", () => {
    expect(maxResizeWidth(3, 5, 3)).toBe(1);
    expect(maxResizeWidth(3, 0, 2)).toBe(2);
    expect(maxResizeWidth(3, 2, 2)).toBe(1);
  });
});

describe("resizeStartColumn", () => {
  it("derives the column offset from the grid cell pitch", () => {
    expect(resizeStartColumn(0, 232)).toBe(0);
    expect(resizeStartColumn(232, 232)).toBe(1);
    expect(resizeStartColumn(430, 232)).toBe(2);
    expect(resizeStartColumn(300, 100)).toBe(3);
  });

  it("falls back to column 0 for degenerate geometry", () => {
    expect(resizeStartColumn(100, 0)).toBe(0);
    expect(resizeStartColumn(-20, 232)).toBe(0);
  });
});
