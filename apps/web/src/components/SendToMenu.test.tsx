/** @vitest-environment jsdom */
import { Children, isValidElement, type ReactElement, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

import type { TransferPayload } from "@dashvu/core";

import SendToMenu from "./SendToMenu";

const mocks = vi.hoisted(() => ({
  toast: vi.fn(),
  plannerCreateMany: vi.fn(),
  plannerRemoveMany: vi.fn(),
  notesReceive: vi.fn(),
  notesRemoveSection: vi.fn(),
  bookmarksCreate: vi.fn(),
  bookmarksRemove: vi.fn(),
  invalidatePlanner: vi.fn(),
  invalidatePages: vi.fn(),
  invalidateSections: vi.fn(),
  invalidateBookmarks: vi.fn(),
  updateSettings: vi.fn(),
  widgets: [] as Array<{
    id: string;
    kind: string;
    title?: string | null;
    groupId?: string | null;
    settings?: Record<string, unknown> | null;
  }>,
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: mocks.toast }),
}));

vi.mock("@/lib/trpc/client", () => ({
  trpc: {
    useUtils: () => ({
      planner: { list: { invalidate: mocks.invalidatePlanner } },
      notes: {
        pages: { invalidate: mocks.invalidatePages },
        listSections: { invalidate: mocks.invalidateSections },
      },
      bookmarks: { list: { invalidate: mocks.invalidateBookmarks } },
    }),
    planner: {
      createMany: { useMutation: () => ({ mutateAsync: mocks.plannerCreateMany }) },
      removeMany: { useMutation: () => ({ mutateAsync: mocks.plannerRemoveMany }) },
    },
    notes: {
      receive: { useMutation: () => ({ mutateAsync: mocks.notesReceive }) },
      removeSection: { useMutation: () => ({ mutateAsync: mocks.notesRemoveSection }) },
    },
    bookmarks: {
      create: { useMutation: () => ({ mutateAsync: mocks.bookmarksCreate }) },
      remove: { useMutation: () => ({ mutateAsync: mocks.bookmarksRemove }) },
    },
  },
}));

vi.mock("./DashboardsProvider", () => ({
  useDashboards: () => ({ widgets: mocks.widgets, updateSettings: mocks.updateSettings }),
}));

beforeEach(() => {
  mocks.toast.mockReset();
  mocks.plannerCreateMany.mockReset();
  mocks.plannerRemoveMany.mockReset();
  mocks.notesReceive.mockReset();
  mocks.notesRemoveSection.mockReset();
  mocks.bookmarksCreate.mockReset();
  mocks.bookmarksRemove.mockReset();
  mocks.invalidatePlanner.mockReset();
  mocks.invalidatePages.mockReset();
  mocks.invalidateSections.mockReset();
  mocks.invalidateBookmarks.mockReset();
  mocks.updateSettings.mockReset();
  mocks.widgets = [];
});

afterEach(cleanup);

const todoPayload: TransferPayload = {
  kind: "note",
  text: "Buy milk",
  content: {
    type: "doc",
    content: [{ type: "paragraph", content: [{ type: "text", text: "Buy milk" }] }],
  },
};

const listPayload: TransferPayload = {
  kind: "note",
  text: "Shopping\nMilk\nBread",
  content: {
    type: "doc",
    content: [
      { type: "paragraph", content: [{ type: "text", text: "Shopping" }] },
      {
        type: "bulletList",
        content: [
          {
            type: "listItem",
            content: [{ type: "paragraph", content: [{ type: "text", text: "Milk" }] }],
          },
          {
            type: "listItem",
            content: [{ type: "paragraph", content: [{ type: "text", text: "Bread" }] }],
          },
        ],
      },
    ],
  },
};

const notePayload: TransferPayload = {
  kind: "note",
  title: "serendipity",
  text: "A useful note",
  content: {
    type: "doc",
    content: [{ type: "paragraph", content: [{ type: "text", text: "A useful note" }] }],
  },
  source: "Dictionary · word",
};

const toastAction = (callIndex: number, altText: string): (() => void) | null => {
  const arg = mocks.toast.mock.calls[callIndex][0] as {
    title: string;
    action?: ReactElement<{ children?: ReactNode }>;
  };
  const children = Children.toArray(arg.action?.props.children ?? []);
  const match = children.find(
    (child) => isValidElement(child) && (child.props as { altText?: string }).altText === altText
  ) as ReactElement<{ onClick?: () => void }> | undefined;
  return match?.props.onClick ?? null;
};

describe("SendToMenu", () => {
  it("renders nothing when the dashboard has no compatible receiver", () => {
    mocks.widgets = [{ id: "w1", kind: "weather", title: "Weather", groupId: "g1" }];
    const { container } = render(<SendToMenu payload={notePayload} />);
    expect(container.innerHTML).toBe("");
    expect(screen.queryByRole("button", { name: "Share" })).toBeNull();
  });

  it("always opens a menu for a single receiver and never sends until the target is clicked", async () => {
    mocks.widgets = [{ id: "w1", kind: "planner", title: "Today", groupId: "g-planner" }];
    mocks.plannerCreateMany.mockResolvedValue([{ id: "todo-1" }]);

    render(<SendToMenu payload={todoPayload} />);
    const trigger = screen.getByRole("button", { name: "Share" });

    fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false });
    expect(screen.queryByRole("menu")).toBeNull();
    expect(mocks.plannerCreateMany).not.toHaveBeenCalled();

    fireEvent.click(trigger);
    expect(screen.getByRole("menu")).toBeTruthy();
    expect(screen.getByRole("menuitem", { name: "Today" })).toBeTruthy();
    expect(mocks.plannerCreateMany).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("menuitem", { name: "Today" }));

    await waitFor(() =>
      expect(mocks.plannerCreateMany).toHaveBeenCalledWith({
        widgetId: "w1",
        mode: "todos",
        texts: ["Buy milk"],
      })
    );
    expect(screen.queryByRole("menu")).toBeNull();
    expect(mocks.invalidatePlanner).toHaveBeenCalled();

    expect((mocks.toast.mock.calls[0][0] as { title: string }).title).toBe("Sent to Today");
    toastAction(0, "Undo")?.();
    await waitFor(() => expect(mocks.plannerRemoveMany).toHaveBeenCalledWith({ ids: ["todo-1"] }));
  });

  it("parses list items into individual Planner todos", async () => {
    mocks.widgets = [{ id: "w1", kind: "planner", title: "Today", groupId: "g-planner" }];
    mocks.plannerCreateMany.mockResolvedValue([{ id: "t1" }, { id: "t2" }]);

    render(<SendToMenu payload={listPayload} />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Today" }));

    await waitFor(() =>
      expect(mocks.plannerCreateMany).toHaveBeenCalledWith({
        widgetId: "w1",
        mode: "todos",
        texts: ["Milk", "Bread"],
      })
    );
    toastAction(0, "Undo")?.();
    await waitFor(() =>
      expect(mocks.plannerRemoveMany).toHaveBeenCalledWith({ ids: ["t1", "t2"] })
    );
  });

  it("lists every note receiver, receives into Notes, and supports Open and Undo", async () => {
    mocks.widgets = [
      {
        id: "w1",
        kind: "notes",
        title: "Scratchpad",
        groupId: "g-notes",
        settings: { activePageId: "page-other" },
      },
      { id: "w2", kind: "planner", title: "Today", groupId: "g-planner" },
    ];
    mocks.notesReceive.mockResolvedValue({
      note: { id: "note-1" },
      inboxPageId: "page-inbox",
    });

    render(<SendToMenu payload={notePayload} />);

    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    expect(screen.getByRole("menuitem", { name: "Scratchpad" })).toBeTruthy();
    expect(screen.getByRole("menuitem", { name: "Today" })).toBeTruthy();

    fireEvent.click(screen.getByRole("menuitem", { name: "Scratchpad" }));

    await waitFor(() =>
      expect(mocks.notesReceive).toHaveBeenCalledWith({
        groupId: "g-notes",
        text: "A useful note",
        content: notePayload.content,
        source: "Dictionary · word",
        url: undefined,
      })
    );
    expect(mocks.invalidatePages).toHaveBeenCalled();
    expect(mocks.invalidateSections).toHaveBeenCalled();
    expect((mocks.toast.mock.calls[0][0] as { title: string }).title).toBe("Sent to Scratchpad");

    toastAction(0, "Open Inbox")?.();
    expect(mocks.updateSettings).toHaveBeenCalledWith("w1", { activePageId: "page-inbox" });

    toastAction(0, "Undo")?.();
    await waitFor(() => expect(mocks.notesRemoveSection).toHaveBeenCalledWith({ id: "note-1" }));
  });

  it("sends link payloads to Bookmarks with Undo", async () => {
    mocks.widgets = [{ id: "w1", kind: "bookmarks", title: "Links", groupId: "g-bm" }];
    mocks.bookmarksCreate.mockResolvedValue({ id: "bm-1" });

    render(
      <SendToMenu
        payload={{
          kind: "link",
          title: "Example",
          url: "https://example.com",
          source: "Feeds",
        }}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Links" }));

    await waitFor(() =>
      expect(mocks.bookmarksCreate).toHaveBeenCalledWith({
        groupId: "g-bm",
        url: "https://example.com",
        title: "Example",
      })
    );
    expect(mocks.invalidateBookmarks).toHaveBeenCalled();
    toastAction(0, "Undo")?.();
    await waitFor(() => expect(mocks.bookmarksRemove).toHaveBeenCalledWith({ id: "bm-1" }));
  });

  it("excludes the originating Notes instance from targets", () => {
    mocks.widgets = [
      { id: "w1", kind: "notes", title: "Scratchpad", groupId: "g-notes" },
      { id: "w2", kind: "notes", title: "Other", groupId: "g-other" },
      { id: "w3", kind: "planner", title: "Today", groupId: "g-planner" },
    ];
    render(<SendToMenu payload={notePayload} sourceGroupId="g-notes" />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    expect(screen.queryByRole("menuitem", { name: "Scratchpad" })).toBeNull();
    expect(screen.getByRole("menuitem", { name: "Other" })).toBeTruthy();
    expect(screen.getByRole("menuitem", { name: "Today" })).toBeTruthy();
  });

  it("reports menu open state changes", () => {
    mocks.widgets = [{ id: "w1", kind: "planner", title: "Today", groupId: "g-planner" }];
    const onOpenChange = vi.fn();
    render(<SendToMenu payload={todoPayload} onOpenChange={onOpenChange} />);

    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    fireEvent.pointerDown(document.body);
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it("closes on outside pointerdown and Escape", () => {
    mocks.widgets = [{ id: "w1", kind: "planner", title: "Today", groupId: "g-planner" }];
    render(<SendToMenu payload={todoPayload} />);

    const trigger = screen.getByRole("button", { name: "Share" });

    fireEvent.click(trigger);
    expect(screen.getByRole("menu")).toBeTruthy();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("menu")).toBeNull();

    fireEvent.click(trigger);
    expect(screen.getByRole("menu")).toBeTruthy();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();

    fireEvent.click(trigger);
    expect(screen.getByRole("menu")).toBeTruthy();
    fireEvent.click(trigger);
    expect(screen.queryByRole("menu")).toBeNull();
    expect(mocks.plannerCreateMany).not.toHaveBeenCalled();
  });

  it("renders the menu attached inside the trigger wrapper and survives scrolling", () => {
    mocks.widgets = [{ id: "w1", kind: "planner", title: "Today", groupId: "g-planner" }];
    render(
      <div data-testid="scroller" style={{ overflowY: "auto" }}>
        <SendToMenu payload={todoPayload} />
      </div>
    );

    const trigger = screen.getByRole("button", { name: "Share" });
    fireEvent.click(trigger);
    const menu = screen.getByRole("menu");

    expect(trigger.parentElement?.contains(menu)).toBe(true);
    expect(menu.className).toContain("absolute");
    expect(menu.className).toContain("top-full");
    expect(menu.style.position).toBe("");

    fireEvent.scroll(screen.getByTestId("scroller"));
    expect(screen.getByRole("menu")).toBe(menu);
  });

  it("flips above when there is no room below inside the scroll container", () => {
    mocks.widgets = [{ id: "w1", kind: "planner", title: "Today", groupId: "g-planner" }];
    const rect = (top: number, height: number, left = 0, width = 20) =>
      ({
        top,
        bottom: top + height,
        height,
        left,
        right: left + width,
        width,
        x: left,
        y: top,
        toJSON: () => ({}),
      }) as DOMRect;
    const spy = vi
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockImplementation(function (this: HTMLElement) {
        if (this.getAttribute("data-testid") === "scroller") return rect(0, 300, 0, 400);
        if (this.getAttribute("role") === "menu") return rect(0, 100, 200, 160);
        if (this.getAttribute("aria-label") === "Share") return rect(260, 20, 200);
        return rect(0, 0);
      });

    try {
      render(
        <div data-testid="scroller" style={{ overflowY: "auto" }}>
          <SendToMenu payload={todoPayload} />
        </div>
      );
      fireEvent.click(screen.getByRole("button", { name: "Share" }));
      const menu = screen.getByRole("menu");
      expect(menu.className).toContain("bottom-full");
      expect(menu.style.maxHeight).toBe("");
    } finally {
      spy.mockRestore();
    }
  });

  it("caps menu height to the available space when neither side fits", () => {
    mocks.widgets = [{ id: "w1", kind: "planner", title: "Today", groupId: "g-planner" }];
    const rect = (top: number, height: number, left = 0, width = 20) =>
      ({
        top,
        bottom: top + height,
        height,
        left,
        right: left + width,
        width,
        x: left,
        y: top,
        toJSON: () => ({}),
      }) as DOMRect;
    const spy = vi
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockImplementation(function (this: HTMLElement) {
        if (this.getAttribute("data-testid") === "scroller") return rect(0, 160, 0, 400);
        if (this.getAttribute("role") === "menu") return rect(0, 120, 200, 160);
        if (this.getAttribute("aria-label") === "Share") return rect(70, 20, 200);
        return rect(0, 0);
      });

    try {
      render(
        <div data-testid="scroller" style={{ overflowY: "auto" }}>
          <SendToMenu payload={todoPayload} />
        </div>
      );
      fireEvent.click(screen.getByRole("button", { name: "Share" }));
      const menu = screen.getByRole("menu");
      expect(menu.className).toContain("top-full");
      expect(menu.style.maxHeight).toBe("66px");
    } finally {
      spy.mockRestore();
    }
  });
});
