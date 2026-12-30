/** @vitest-environment jsdom */
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

import SortableWidget from "./SortableWidget";

vi.mock("@dnd-kit/sortable", () => ({
  useSortable: () => ({
    attributes: {},
    listeners: {},
    setNodeRef: vi.fn(),
    transform: null,
    transition: undefined,
    isDragging: false,
  }),
}));

vi.mock("./SettingsDrawer", () => ({
  useSettings: () => ({
    openAppSettings: vi.fn(),
    openWidgetSettings: vi.fn(),
    close: vi.fn(),
  }),
}));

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

const widget = {
  id: "w1",
  kind: "calendar" as const,
  title: "Calendar",
  size: "1w1h" as const,
  position: 0,
  settings: null,
};

const renderWidget = ({ editMode = true }: { editMode?: boolean } = {}) => {
  const onResize = vi.fn();

  vi.spyOn(window, "getComputedStyle").mockReturnValue({
    gridTemplateColumns: "200px 200px 200px",
    columnGap: "32px",
    rowGap: "32px",
  } as CSSStyleDeclaration);

  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
    this: HTMLElement
  ) {
    if (this.tagName === "SECTION") return rect(100, 50, 200, 384);
    if (this.dataset.testid === "grid") return rect(100, 50, 664, 384);
    return rect(0, 0, 0, 0);
  });

  const utils = render(
    <div data-testid="grid">
      <SortableWidget
        widget={widget}
        editMode={editMode}
        saving={false}
        index={0}
        total={1}
        onMove={vi.fn()}
        onRemove={vi.fn()}
        onResize={onResize}
        onSettingsChange={vi.fn()}
      />
    </div>
  );

  return { onResize, section: utils.container.querySelector("section") as HTMLElement };
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("SortableWidget resize preview", () => {
  it("keeps the card size and content frozen while dragging, then commits the snapped size", () => {
    const { onResize, section } = renderWidget();
    const initialClass = section.className;
    const initialContent = section.textContent;
    const handle = screen.getByRole("separator");

    fireEvent.pointerDown(handle, { button: 0, pointerId: 1, clientX: 500, clientY: 300 });
    fireEvent.pointerMove(handle, {
      pointerId: 1,
      clientX: 500 + 232,
      clientY: 300 + 416,
    });

    expect(section.className).toBe(initialClass);
    expect(section.textContent).toBe(initialContent);
    expect(onResize).not.toHaveBeenCalled();
    expect(document.querySelector('[data-resize-preview="badge"]')?.textContent).toBe("2w2h");

    fireEvent.pointerUp(handle, { pointerId: 1, clientX: 500 + 232, clientY: 300 + 416 });

    expect(onResize).toHaveBeenCalledWith("w1", "2w2h");
    expect(section.className).toBe(initialClass);
  });

  it("does not render a resize handle outside edit mode", () => {
    renderWidget({ editMode: false });

    expect(screen.queryByRole("separator")).toBeNull();
  });
});
