/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

import { readScrollOffset, writeScrollOffset } from "@/lib/dashboard-scroll";

import { DashboardsProvider, useDashboards } from "./DashboardsProvider";
import Dashboard from "./Dashboard";
import NavBar from "./NavBar";

const mocks = vi.hoisted(() => {
  const listeners = new Set<() => void>();
  const mocks = {
    saveLayout: vi.fn(),
    toast: vi.fn(),
    loadingIds: new Set<string>(),
    session: { user: { name: "Test User" } } as { user: { name: string } } | null,
    version: 0,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    notify: () => {
      mocks.version += 1;
      for (const listener of listeners) listener();
    },
  };
  return mocks;
});

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: mocks.toast }),
}));

vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));

vi.mock("@/lib/trpc/client", async () => {
  const { useSyncExternalStore, useState } = await import("react");

  let updateActive: ((updater: unknown) => void) | null = null;

  const noopMutation = () => ({
    mutate: vi.fn(),
    mutateAsync: vi.fn().mockResolvedValue(undefined),
    isPending: false,
  });

  return {
    trpc: {
      useUtils: () => ({
        dashboard: {
          get: {
            setData: (_input: unknown, updater: unknown) => updateActive?.(updater),
            invalidate: vi.fn(),
          },
          list: { setData: vi.fn(), invalidate: vi.fn() },
          listInstances: { invalidate: vi.fn() },
        },
      }),
      dashboard: {
        list: {
          useQuery: (_input: unknown, opts?: { initialData?: unknown }) => ({
            data: opts?.initialData ?? [],
          }),
        },
        get: {
          useQuery: (
            input: { id: string },
            opts?: {
              initialData?: { id: string; name: string; widgets: unknown[] };
            }
          ) => {
            useSyncExternalStore(
              mocks.subscribe,
              () => mocks.version,
              () => mocks.version
            );
            const [data, setData] = useState(
              opts?.initialData ?? { id: input.id, name: "", widgets: [] }
            );
            updateActive = (updater) =>
              setData((prev: typeof data) =>
                typeof updater === "function"
                  ? (updater as (current: typeof prev) => typeof prev)(prev)
                  : (updater as typeof prev)
              );
            const loading = mocks.loadingIds.has(input.id);
            return { data: loading ? undefined : data, isLoading: loading };
          },
        },
        saveLayout: {
          useMutation: () => ({
            isPending: false,
            mutate: vi.fn(),
            mutateAsync: mocks.saveLayout,
          }),
        },
        updateInstance: { useMutation: noopMutation },
        createInstance: { useMutation: noopMutation },
        setActive: { useMutation: noopMutation },
        create: { useMutation: noopMutation },
        rename: { useMutation: noopMutation },
        remove: { useMutation: noopMutation },
        reorder: { useMutation: noopMutation },
      },
    },
  };
});

vi.mock("next-auth/react", () => ({
  useSession: () => ({ data: mocks.session }),
  signIn: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("./SettingsDrawer", () => ({
  useSettings: () => ({
    openAppSettings: vi.fn(),
    openWidgetSettings: vi.fn(),
    close: vi.fn(),
  }),
}));

const bootstrap = {
  dashboards: [{ id: "d1", name: "Home", position: 0 }],
  activeId: "d1",
  active: { id: "d1", name: "Home", widgets: [] },
};

const renderApp = () =>
  render(
    <DashboardsProvider initial={bootstrap}>
      <NavBar />
      <Dashboard />
    </DashboardsProvider>
  );

beforeEach(() => {
  mocks.saveLayout.mockReset();
  mocks.saveLayout.mockResolvedValue({ widgets: [] });
  mocks.toast.mockReset();
  mocks.loadingIds.clear();
  mocks.session = { user: { name: "Test User" } };
  localStorage.clear();
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Empty dashboard and toolbar", () => {
  it("shows the view-mode empty state and Edit toolbar button", () => {
    renderApp();

    expect(screen.getByText("No widgets yet.")).toBeTruthy();
    expect(screen.getByText("Click Edit to start adding widgets to your dashboard.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Edit" })).toBeTruthy();
    expect(screen.queryByText("Use Add widget to build your dashboard.")).toBeNull();
    expect(screen.queryByRole("button", { name: /Add widget/i })).toBeNull();
  });

  it("switches to Done and edit-mode empty-state copy when Edit is clicked", () => {
    renderApp();

    fireEvent.click(screen.getByRole("button", { name: "Edit" }));

    expect(screen.getByRole("button", { name: "Done" })).toBeTruthy();
    expect(screen.getByText("Use Add widget to build your dashboard.")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Add widget/i })).toBeTruthy();
  });

  it("adds a widget from the toolbar menu at 1w1h", async () => {
    renderApp();

    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.click(screen.getByRole("button", { name: /Add widget/i }));
    fireEvent.click(screen.getByRole("button", { name: "Calendar" }));

    await waitFor(() => expect(mocks.saveLayout).toHaveBeenCalledTimes(1));

    expect(mocks.saveLayout).toHaveBeenCalledWith(
      expect.objectContaining({
        dashboardId: "d1",
        widgets: [
          expect.objectContaining({
            kind: "calendar",
            size: "1w1h",
            position: 0,
          }),
        ],
      })
    );

    await waitFor(() => expect(document.querySelector("[data-widget-id]")).toBeTruthy());
    expect(screen.getByRole("heading", { name: "Calendar" })).toBeTruthy();
  });
});

const twoDashboards = {
  dashboards: [
    { id: "d1", name: "Home", position: 0 },
    { id: "d2", name: "Work", position: 1 },
  ],
  activeId: "d1",
  active: { id: "d1", name: "Home", widgets: [] },
};

const renderTwoDashboards = () =>
  render(
    <DashboardsProvider initial={twoDashboards}>
      <NavBar />
      <Dashboard />
    </DashboardsProvider>
  );

function mockWindowScroll(initial = 0) {
  let current = initial;
  const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(((
    x?: ScrollToOptions | number,
    y?: number
  ) => {
    if (typeof x === "number") {
      current = y ?? 0;
    } else if (x) {
      current = x.top ?? 0;
    }
  }) as typeof window.scrollTo);
  vi.spyOn(window, "scrollY", "get").mockImplementation(() => current);
  const setScrollY = (value: number) => {
    current = value;
  };
  return { scrollTo, setScrollY };
}

function DashboardRemover() {
  const { removeDashboard } = useDashboards();
  return (
    <>
      <button type="button" onClick={() => void removeDashboard("d1")}>
        remove-d1
      </button>
      <button type="button" onClick={() => void removeDashboard("d2")}>
        remove-d2
      </button>
    </>
  );
}

describe("Dashboard scroll", () => {
  it("restores the active dashboard offset on initial mount", () => {
    writeScrollOffset("d1", 450);
    const { scrollTo } = mockWindowScroll();

    renderTwoDashboards();

    expect(scrollTo).toHaveBeenCalledWith(0, 450);
  });

  it("restores each dashboard offset on switch", () => {
    writeScrollOffset("d1", 300);
    writeScrollOffset("d2", 700);
    const { scrollTo } = mockWindowScroll();

    renderTwoDashboards();
    expect(scrollTo).toHaveBeenCalledWith(0, 300);

    scrollTo.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Work" }));
    expect(scrollTo).toHaveBeenCalledWith(0, 700);

    scrollTo.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Home" }));
    expect(scrollTo).toHaveBeenCalledWith(0, 300);
  });

  it("starts an unvisited dashboard at the top", () => {
    writeScrollOffset("d1", 500);
    const { scrollTo } = mockWindowScroll();

    renderTwoDashboards();
    expect(scrollTo).toHaveBeenCalledWith(0, 500);

    scrollTo.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Work" }));
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
  });

  it("reserves previous content height while loading and restores the target offset after load", () => {
    mocks.loadingIds.add("d2");
    writeScrollOffset("d2", 700);
    const { scrollTo } = mockWindowScroll(600);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (
      this: HTMLElement
    ) {
      return this.hasAttribute("data-dashboard-content") ? 1400 : 0;
    });

    renderTwoDashboards();
    const content = document.querySelector("[data-dashboard-content]") as HTMLElement;
    expect(content.style.minHeight).toBe("");

    fireEvent.click(screen.getByRole("button", { name: "Work" }));

    const loadingContent = document.querySelector("[data-dashboard-content]") as HTMLElement;
    expect(loadingContent.style.minHeight).toBe("1400px");
    expect(loadingContent.querySelectorAll(".animate-pulse").length).toBeGreaterThan(0);
    expect(scrollTo).not.toHaveBeenCalled();

    act(() => {
      mocks.loadingIds.delete("d2");
      mocks.notify();
    });

    expect(scrollTo).toHaveBeenCalledWith(0, 700);
    expect(
      (document.querySelector("[data-dashboard-content]") as HTMLElement).style.minHeight
    ).toBe("");
  });

  it("persists scroll offsets and flushes pending writes on hide/pagehide/switch", () => {
    const { setScrollY } = mockWindowScroll();
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
      frames.push(callback);
      return frames.length;
    });
    const cancel = vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => undefined);

    renderTwoDashboards();

    setScrollY(620);
    window.dispatchEvent(new Event("scroll"));
    expect(readScrollOffset("d1")).toBeNull();
    act(() => {
      frames.shift()?.(0);
    });
    expect(readScrollOffset("d1")).toBe(620);

    setScrollY(740);
    window.dispatchEvent(new Event("scroll"));
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(readScrollOffset("d1")).toBe(740);

    setScrollY(860);
    window.dispatchEvent(new Event("scroll"));
    act(() => {
      window.dispatchEvent(new Event("pagehide"));
    });
    expect(readScrollOffset("d1")).toBe(860);

    setScrollY(900);
    window.dispatchEvent(new Event("scroll"));
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "Work" }));
    });
    expect(readScrollOffset("d1")).toBe(900);
    expect(readScrollOffset("d2")).toBeNull();
    expect(cancel).toHaveBeenCalled();
  });

  it("clears the stored offset when a dashboard is removed", async () => {
    writeScrollOffset("d2", 500);

    render(
      <DashboardsProvider initial={twoDashboards}>
        <DashboardRemover />
      </DashboardsProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: "remove-d2" }));

    await waitFor(() => expect(readScrollOffset("d2")).toBeNull());
  });

  it("clears the stored offset after the active dashboard is removed", async () => {
    writeScrollOffset("d1", 300);
    mockWindowScroll();

    render(
      <DashboardsProvider initial={twoDashboards}>
        <NavBar />
        <Dashboard />
        <DashboardRemover />
      </DashboardsProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: "remove-d1" }));

    await waitFor(() => expect(readScrollOffset("d1")).toBeNull());
  });
});
