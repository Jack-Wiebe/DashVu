/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

import { PreferencesProvider } from "./PreferencesProvider";
import QuickStartWizard from "./QuickStartWizard";
import { SettingsProvider, useSettings } from "./SettingsDrawer";

const mocks = vi.hoisted(() => ({
  updatePreferences: vi.fn(),
  setEditMode: vi.fn(),
  ready: true,
  session: { user: { name: "Test User" } } as { user: { name: string } } | null,
}));

vi.mock("@/lib/trpc/client", () => ({
  trpc: {
    user: {
      updatePreferences: {
        useMutation: () => ({ mutate: mocks.updatePreferences }),
      },
    },
  },
}));

vi.mock("next-auth/react", () => ({
  useSession: () => ({ data: mocks.session }),
  signIn: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock("./DashboardsProvider", () => ({
  useDashboards: () => ({ ready: mocks.ready, setEditMode: mocks.setEditMode }),
}));

beforeEach(() => {
  mocks.updatePreferences.mockReset();
  mocks.setEditMode.mockReset();
  mocks.ready = true;
  mocks.session = { user: { name: "Test User" } };
});

afterEach(cleanup);

const renderWizard = (initialSettings?: Record<string, unknown> | null) =>
  render(
    <PreferencesProvider initialSettings={initialSettings}>
      <QuickStartWizard />
    </PreferencesProvider>
  );

const OpenSettingsButton = () => {
  const { openAppSettings } = useSettings();
  return (
    <button type="button" onClick={openAppSettings}>
      Open settings
    </button>
  );
};

describe("QuickStartWizard", () => {
  it("auto-opens for signed-in ready users without quickStartDone", async () => {
    renderWizard(null);

    expect(await screen.findByRole("dialog")).toBeTruthy();
    expect(screen.getByText("Welcome to DashVu")).toBeTruthy();
    expect(screen.getByRole("group", { name: "Step 1 of 5" })).toBeTruthy();
  });

  it("does not auto-open when quickStartDone is already set", async () => {
    renderWizard({ quickStartDone: true });

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(mocks.updatePreferences).not.toHaveBeenCalled();
  });

  it("does not auto-open for signed-out users", async () => {
    mocks.session = null;
    renderWizard(null);

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("navigates forward and back through the five steps", async () => {
    renderWizard(null);
    await screen.findByRole("dialog");

    expect(screen.getByText("Welcome to DashVu")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Back" }).hasAttribute("disabled")).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("Dashboards & tabs")).toBeTruthy();
    expect(screen.getByRole("group", { name: "Step 2 of 5" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByText("Welcome to DashVu")).toBeTruthy();

    for (let index = 0; index < 4; index += 1) {
      fireEvent.click(screen.getByRole("button", { name: "Next" }));
    }

    expect(screen.getByText("Make it yours")).toBeTruthy();
    expect(screen.getByRole("group", { name: "Step 5 of 5" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Start building" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Next" })).toBeNull();
  });

  it("persists quickStartDone and closes on Skip without reopening", async () => {
    renderWizard(null);
    await screen.findByRole("dialog");

    fireEvent.click(screen.getByRole("button", { name: "Skip" }));

    expect(mocks.updatePreferences).toHaveBeenCalledWith({
      settings: { quickStartDone: true },
    });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("persists quickStartDone and closes when dismissed with Escape", async () => {
    renderWizard(null);
    await screen.findByRole("dialog");

    fireEvent.keyDown(document, { key: "Escape" });

    expect(mocks.updatePreferences).toHaveBeenCalledWith({
      settings: { quickStartDone: true },
    });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("closes, persists, and enters edit mode on Start building", async () => {
    renderWizard(null);
    await screen.findByRole("dialog");

    for (let index = 0; index < 4; index += 1) {
      fireEvent.click(screen.getByRole("button", { name: "Next" }));
    }
    fireEvent.click(screen.getByRole("button", { name: "Start building" }));

    expect(mocks.updatePreferences).toHaveBeenCalledWith({
      settings: { quickStartDone: true },
    });
    expect(mocks.setEditMode).toHaveBeenCalledWith(true);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("persists quickStartDone once when closed with the X button", async () => {
    render(
      <PreferencesProvider initialSettings={null}>
        <SettingsProvider>
          <OpenSettingsButton />
          <QuickStartWizard />
        </SettingsProvider>
      </PreferencesProvider>
    );
    await screen.findByRole("dialog");

    fireEvent.click(screen.getByRole("button", { name: "Close" }));

    expect(mocks.updatePreferences).toHaveBeenCalledTimes(1);
    expect(mocks.updatePreferences).toHaveBeenCalledWith({
      settings: { quickStartDone: true },
    });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

    fireEvent.click(screen.getByRole("button", { name: "Open settings" }));
    fireEvent.click(await screen.findByRole("button", { name: "Quick start" }));
    expect(await screen.findByText("Welcome to DashVu")).toBeTruthy();
    expect(mocks.updatePreferences).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(mocks.updatePreferences).toHaveBeenCalledTimes(1);
  });

  it("persists quickStartDone and closes when the overlay is clicked", async () => {
    renderWizard(null);
    await screen.findByRole("dialog");

    const overlay = document.querySelector(".fixed.inset-0") as HTMLElement;
    expect(overlay).toBeTruthy();
    fireEvent.pointerDown(overlay);
    fireEvent.click(overlay);

    expect(mocks.updatePreferences).toHaveBeenCalledWith({
      settings: { quickStartDone: true },
    });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("reopens from the Settings drawer", async () => {
    render(
      <PreferencesProvider initialSettings={{ quickStartDone: true }}>
        <SettingsProvider>
          <OpenSettingsButton />
          <QuickStartWizard />
        </SettingsProvider>
      </PreferencesProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: "Open settings" }));
    fireEvent.click(await screen.findByRole("button", { name: "Quick start" }));

    expect(await screen.findByText("Welcome to DashVu")).toBeTruthy();
    expect(screen.getByRole("dialog", { name: "Welcome to DashVu" })).toBeTruthy();
    expect(mocks.updatePreferences).not.toHaveBeenCalled();
  });
});
