/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

import { DashboardsProvider } from "./DashboardsProvider";
import Dashboard from "./Dashboard";
import NavBar from "./NavBar";

const mocks = vi.hoisted(() => ({
  saveLayout: vi.fn(),
  toast: vi.fn(),
  session: { user: { name: "Test User" } } as { user: { name: string } } | null,
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: mocks.toast }),
}));

vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));

vi.mock("@/lib/trpc/client", async () => {
  const { useState } = await import("react");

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
            const [data, setData] = useState(
              opts?.initialData ?? { id: input.id, name: "", widgets: [] }
            );
            updateActive = (updater) =>
              setData((prev: typeof data) =>
                typeof updater === "function"
                  ? (updater as (current: typeof prev) => typeof prev)(prev)
                  : (updater as typeof prev)
              );
            return { data, isLoading: false };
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
  mocks.session = { user: { name: "Test User" } };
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
