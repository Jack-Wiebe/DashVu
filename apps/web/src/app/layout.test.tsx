/** @vitest-environment jsdom */
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import RootLayout from "./layout";

vi.mock("next/font/google", () => ({
  Inter: () => ({ className: "font-inter" }),
}));

vi.mock("@/auth", () => ({
  auth: vi.fn(async () => null),
}));

vi.mock("@dashvu/api", () => ({
  createCaller: vi.fn(),
  createContext: vi.fn(),
}));

vi.mock("@/lib/trpc/client", () => ({
  TRPCProvider: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock("@/components/NavBar", () => ({
  default: () => <nav />,
}));

vi.mock("@/components/DashboardsProvider", () => ({
  DashboardsProvider: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock("@/components/PreferencesProvider", () => ({
  PreferencesProvider: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock("@/components/SettingsDrawer", () => ({
  SettingsProvider: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock("@/components/QuickStartWizard", () => ({
  default: () => null,
}));

vi.mock("@/components/SessionProvider", () => ({
  default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock("@/components/ui/toaster", () => ({
  Toaster: () => null,
}));

vi.mock("@vercel/analytics/next", () => ({
  Analytics: () => <div data-testid="vercel-analytics" />,
}));

const renderLayout = async () =>
  renderToStaticMarkup((await RootLayout({ children: <div>content</div> })) as ReactElement);

const originalVercel = process.env.VERCEL;

afterEach(() => {
  if (originalVercel === undefined) {
    delete process.env.VERCEL;
  } else {
    process.env.VERCEL = originalVercel;
  }
});

describe("RootLayout analytics", () => {
  it("omits analytics outside Vercel", async () => {
    delete process.env.VERCEL;

    const html = await renderLayout();

    expect(html).not.toContain('data-testid="vercel-analytics"');
  });

  it("renders analytics on Vercel deployments", async () => {
    process.env.VERCEL = "1";

    const html = await renderLayout();

    expect(html).toContain('data-testid="vercel-analytics"');
  });
});
