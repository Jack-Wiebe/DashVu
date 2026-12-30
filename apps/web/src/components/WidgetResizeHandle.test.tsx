/** @vitest-environment jsdom */
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

import WidgetResizeHandle from "./WidgetResizeHandle";

const rect = (left: number, top: number, width: number, height: number): DOMRect =>
  ({
    left,
    top,
    right: left + width,
    bottom: top + height,
    width,
    height,
    x: left,
    y: top,
    toJSON: () => ({}),
  }) as DOMRect;

const setup = ({
  size = "1w1h",
  disabled = false,
  sectionLeft = 100,
  gridLeft = 100,
  gridColumns = "200px 200px 200px",
}: {
  size?: "1w1h" | "2w1h" | "3w1h" | "1w6h";
  disabled?: boolean;
  sectionLeft?: number;
  gridLeft?: number;
  gridColumns?: string;
} = {}) => {
  const onResize = vi.fn();

  vi.spyOn(window, "getComputedStyle").mockReturnValue({
    gridTemplateColumns: gridColumns,
    columnGap: "32px",
    rowGap: "32px",
  } as CSSStyleDeclaration);

  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
    this: HTMLElement
  ) {
    if (this.tagName === "SECTION") return rect(sectionLeft, 50, 200, 384);
    if (this.dataset.testid === "grid") return rect(gridLeft, 50, 664, 384);
    return rect(0, 0, 0, 0);
  });

  const utils = render(
    <div data-testid="grid">
      <section>
        <WidgetResizeHandle size={size} disabled={disabled} onResize={onResize} />
      </section>
    </div>
  );

  return { onResize, handle: screen.getByRole("separator"), ...utils };
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("WidgetResizeHandle", () => {
  it("shows a fixed portal outline and live size badge while dragging, then commits on release", () => {
    const { handle, onResize } = setup();

    fireEvent.pointerDown(handle, { button: 0, pointerId: 1, clientX: 500, clientY: 300 });

    const outline = document.querySelector('[data-resize-preview="outline"]') as HTMLElement;
    const badge = document.querySelector('[data-resize-preview="badge"]') as HTMLElement;
    expect(outline).toBeTruthy();
    expect(badge.textContent).toBe("1w1h");
    expect(outline.style.left).toBe("100px");
    expect(outline.style.top).toBe("50px");
    expect(outline.style.width).toBe("200px");
    expect(outline.style.height).toBe("384px");

    fireEvent.pointerMove(handle, {
      pointerId: 1,
      clientX: 500 + 232,
      clientY: 300 + 416,
    });

    expect(badge.textContent).toBe("2w2h");
    expect(outline.style.width).toBe("432px");
    expect(outline.style.height).toBe("800px");
    expect(badge.style.left).toBe("744px");
    expect(badge.style.top).toBe("728px");
    expect(onResize).not.toHaveBeenCalled();

    fireEvent.pointerUp(handle, { pointerId: 1, clientX: 500 + 232, clientY: 300 + 416 });

    expect(onResize).toHaveBeenCalledWith("2w2h");
    expect(document.querySelector('[data-resize-preview="outline"]')).toBeNull();
    expect(document.querySelector('[data-resize-preview="badge"]')).toBeNull();
  });

  it("tracks the pointer smoothly and emphasizes the outline near snapped sizes", () => {
    const { handle } = setup();

    fireEvent.pointerDown(handle, { button: 0, pointerId: 1, clientX: 500, clientY: 300 });

    const outline = () => document.querySelector('[data-resize-preview="outline"]') as HTMLElement;
    const badge = () => document.querySelector('[data-resize-preview="badge"]') as HTMLElement;

    expect(outline().style.width).toBe("200px");
    expect(outline().style.height).toBe("384px");
    expect(outline().dataset.snapped).toBe("true");

    fireEvent.pointerMove(handle, { pointerId: 1, clientX: 600, clientY: 300 });

    expect(outline().style.width).toBe("300px");
    expect(outline().style.height).toBe("384px");
    expect(outline().dataset.snapped).toBe("false");
    expect(outline().className).toContain("border-dashed");
    expect(badge().textContent).toBe("1w1h");

    fireEvent.pointerMove(handle, { pointerId: 1, clientX: 500 + 224, clientY: 300 + 100 });

    expect(outline().style.width).toBe("424px");
    expect(outline().style.height).toBe("484px");
    expect(outline().dataset.snapped).toBe("false");
    expect(badge().textContent).toBe("2w1h");

    fireEvent.pointerMove(handle, { pointerId: 1, clientX: 500 + 224, clientY: 300 });

    expect(outline().style.width).toBe("424px");
    expect(outline().dataset.snapped).toBe("true");
    expect(outline().className).not.toContain("border-dashed");
    expect(badge().textContent).toBe("2w1h");
  });

  it("reverts on Escape without committing", () => {
    const { handle, onResize } = setup();

    fireEvent.pointerDown(handle, { button: 0, pointerId: 1, clientX: 500, clientY: 300 });
    fireEvent.pointerMove(handle, {
      pointerId: 1,
      clientX: 500 + 232,
      clientY: 300 + 416,
    });
    expect(document.querySelector('[data-resize-preview="badge"]')?.textContent).toBe("2w2h");

    fireEvent.keyDown(window, { key: "Escape" });

    expect(document.querySelector('[data-resize-preview="outline"]')).toBeNull();
    fireEvent.pointerUp(handle, { pointerId: 1 });
    expect(onResize).not.toHaveBeenCalled();
  });

  it("reverts on pointercancel without committing", () => {
    const { handle, onResize } = setup();

    fireEvent.pointerDown(handle, { button: 0, pointerId: 1, clientX: 500, clientY: 300 });
    fireEvent.pointerMove(handle, {
      pointerId: 1,
      clientX: 500 + 232,
      clientY: 300 + 416,
    });
    fireEvent.pointerCancel(handle, { pointerId: 1 });

    expect(document.querySelector('[data-resize-preview="outline"]')).toBeNull();
    expect(onResize).not.toHaveBeenCalled();
  });

  it("clamps the preview width to the remaining columns from the current placement", () => {
    const { handle, onResize } = setup({ sectionLeft: 564 });

    fireEvent.pointerDown(handle, { button: 0, pointerId: 1, clientX: 700, clientY: 300 });
    fireEvent.pointerMove(handle, { pointerId: 1, clientX: 1700, clientY: 300 });

    expect(document.querySelector('[data-resize-preview="badge"]')?.textContent).toBe("1w1h");
    expect(
      (document.querySelector('[data-resize-preview="outline"]') as HTMLElement).style.width
    ).toBe("200px");
    fireEvent.pointerUp(handle, { pointerId: 1 });
    expect(onResize).not.toHaveBeenCalled();
  });

  it("resizes with keyboard arrows and clamps to the available width", () => {
    const { handle, onResize, rerender } = setup();
    const renderWith = (size: "1w1h" | "2w1h" | "3w1h" | "1w6h", sectionLeft = 100) => {
      vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
        this: HTMLElement
      ) {
        if (this.tagName === "SECTION") return rect(sectionLeft, 50, 200, 384);
        if (this.dataset.testid === "grid") return rect(100, 50, 664, 384);
        return rect(0, 0, 0, 0);
      });
      rerender(
        <div data-testid="grid">
          <section>
            <WidgetResizeHandle size={size} onResize={onResize} />
          </section>
        </div>
      );
    };

    fireEvent.keyDown(handle, { key: "ArrowRight" });
    expect(onResize).toHaveBeenCalledWith("2w1h");

    onResize.mockClear();
    renderWith("2w1h");
    fireEvent.keyDown(handle, { key: "ArrowLeft" });
    expect(onResize).toHaveBeenCalledWith("1w1h");

    onResize.mockClear();
    renderWith("1w1h");
    fireEvent.keyDown(handle, { key: "ArrowUp" });
    expect(onResize).toHaveBeenCalledWith("1w2h");

    onResize.mockClear();
    renderWith("1w6h");
    fireEvent.keyDown(handle, { key: "ArrowUp" });
    expect(onResize).not.toHaveBeenCalled();

    onResize.mockClear();
    renderWith("3w1h");
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    expect(onResize).not.toHaveBeenCalled();

    onResize.mockClear();
    renderWith("1w1h", 564);
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    expect(onResize).not.toHaveBeenCalled();
  });

  it("ignores pointer and keyboard input while disabled", () => {
    const { handle, onResize } = setup({ disabled: true });

    fireEvent.pointerDown(handle, { button: 0, pointerId: 1, clientX: 500, clientY: 300 });
    expect(document.querySelector('[data-resize-preview="outline"]')).toBeNull();

    fireEvent.keyDown(handle, { key: "ArrowRight" });
    expect(onResize).not.toHaveBeenCalled();
  });
});
