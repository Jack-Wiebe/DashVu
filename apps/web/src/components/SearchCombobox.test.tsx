/** @vitest-environment jsdom */
import { useRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

import SearchCombobox, { resolveComboboxPlacement } from "./SearchCombobox";

afterEach(cleanup);

const items = [
  { id: "a", label: "Alpha" },
  { id: "b", label: "Beta" },
];

const setup = (
  overrides: Partial<React.ComponentProps<typeof SearchCombobox<(typeof items)[number]>>> = {}
) => {
  const props = {
    query: "al",
    onQueryChange: vi.fn(),
    results: items,
    getKey: (item: (typeof items)[number]) => item.id,
    getLabel: (item: (typeof items)[number]) => item.label,
    onSelect: vi.fn(),
    open: true,
    onDismiss: vi.fn(),
    placeholder: "Search places…",
    ...overrides,
  };
  const utils = render(<SearchCombobox {...props} />);
  return { props, ...utils };
};

describe("SearchCombobox", () => {
  it("wires the input and the results list", () => {
    const { props } = setup();

    const input = screen.getByPlaceholderText("Search places…");
    fireEvent.change(input, { target: { value: "be" } });
    expect(props.onQueryChange).toHaveBeenCalledWith("be");

    fireEvent.click(screen.getByText("Alpha"));
    expect(props.onSelect).toHaveBeenCalledWith(items[0]);
  });

  it("hides the list when closed or when there are no results", () => {
    const { rerender, props } = setup();
    expect(screen.getByText("Alpha")).toBeTruthy();

    rerender(<SearchCombobox {...props} open={false} />);
    expect(screen.queryByText("Alpha")).toBeNull();

    rerender(<SearchCombobox {...props} open results={[]} />);
    expect(screen.queryByText("Alpha")).toBeNull();
  });

  it("calls onEscape when provided, otherwise onDismiss on Esc", () => {
    const { props, rerender } = setup();
    fireEvent.keyDown(screen.getByPlaceholderText("Search places…"), { key: "Escape" });
    expect(props.onDismiss).toHaveBeenCalledTimes(1);

    const onEscape = vi.fn();
    rerender(<SearchCombobox {...props} onEscape={onEscape} />);
    fireEvent.keyDown(screen.getByPlaceholderText("Search places…"), { key: "Escape" });
    expect(onEscape).toHaveBeenCalledTimes(1);
    expect(props.onDismiss).toHaveBeenCalledTimes(1);
  });

  it("submits from the form", () => {
    const onSubmit = vi.fn();
    const { props } = setup({ onSubmit });

    fireEvent.submit(
      screen.getByPlaceholderText("Search places…").closest("form") as HTMLFormElement
    );
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(props.onQueryChange).not.toHaveBeenCalled();
  });

  it("dismisses on outside clicks, ignoring excluded refs", () => {
    const onDismiss = vi.fn();
    const Excluded = () => {
      const toggleRef = useRef<HTMLButtonElement>(null);
      return (
        <div>
          <button ref={toggleRef} type="button">
            Toggle
          </button>
          <SearchCombobox
            query=""
            onQueryChange={vi.fn()}
            results={items}
            getKey={(item) => item.id}
            getLabel={(item) => item.label}
            onSelect={vi.fn()}
            open
            onDismiss={onDismiss}
            excludeRefs={[toggleRef]}
            placeholder="Search places…"
          />
        </div>
      );
    };

    render(<Excluded />);

    fireEvent.mouseDown(screen.getByText("Toggle"));
    expect(onDismiss).not.toHaveBeenCalled();

    fireEvent.mouseDown(document.body);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("resolves placement from the field's position within its boundary", () => {
    const boundary = { top: 100, height: 400 };
    expect(resolveComboboxPlacement({ top: 120, height: 32 }, boundary)).toBe("bottom");
    expect(resolveComboboxPlacement({ top: 420, height: 32 }, boundary)).toBe("top");
    expect(resolveComboboxPlacement({ top: 284, height: 32 }, boundary)).toBe("bottom");
    expect(resolveComboboxPlacement({ top: 300, height: 32 }, boundary)).toBe("top");
  });

  it("falls back to the viewport midpoint when the boundary has no height", () => {
    const original = window.innerHeight;
    Object.defineProperty(window, "innerHeight", { configurable: true, value: 800 });
    try {
      expect(resolveComboboxPlacement({ top: 100, height: 32 }, null)).toBe("bottom");
      expect(resolveComboboxPlacement({ top: 700, height: 32 }, null)).toBe("top");
      expect(resolveComboboxPlacement({ top: 700, height: 32 }, { top: 0, height: 0 })).toBe("top");
    } finally {
      Object.defineProperty(window, "innerHeight", { configurable: true, value: original });
    }
  });

  it("renders results above the field when it sits in the lower half of its section", () => {
    const rect = (top: number, height: number) =>
      ({
        top,
        bottom: top + height,
        height,
        left: 0,
        right: 200,
        width: 200,
        x: 0,
        y: top,
        toJSON: () => ({}),
      }) as DOMRect;

    const spy = vi
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockImplementation(function (this: HTMLElement) {
        if (this.tagName === "SECTION") return rect(100, 400);
        return rect(420, 32);
      });

    try {
      const props = {
        query: "al",
        onQueryChange: vi.fn(),
        results: items,
        getKey: (item: (typeof items)[number]) => item.id,
        getLabel: (item: (typeof items)[number]) => item.label,
        onSelect: vi.fn(),
        open: true,
        onDismiss: vi.fn(),
        placeholder: "Search places…",
      };

      const { rerender } = render(
        <section>
          <SearchCombobox {...props} />
        </section>
      );
      expect(screen.getByText("Alpha").closest("ul")?.className).toContain("bottom-full");

      spy.mockImplementation(function (this: HTMLElement) {
        if (this.tagName === "SECTION") return rect(100, 400);
        return rect(120, 32);
      });
      rerender(
        <section>
          <SearchCombobox {...props} query="alp" />
        </section>
      );
      expect(screen.getByText("Alpha").closest("ul")?.className).toContain("top-full");
    } finally {
      spy.mockRestore();
    }
  });

  it("renders per-result actions next to the select button", () => {
    const onAction = vi.fn();
    const onSelect = vi.fn();
    const { props } = setup({
      onSelect,
      renderAction: (item) => (
        <button type="button" onClick={() => onAction(item.id)}>
          Save {item.label}
        </button>
      ),
    });

    fireEvent.click(screen.getByText("Save Beta"));
    expect(onAction).toHaveBeenCalledWith("b");
    expect(onSelect).not.toHaveBeenCalled();
    expect(props.results).toHaveLength(2);
  });
});
