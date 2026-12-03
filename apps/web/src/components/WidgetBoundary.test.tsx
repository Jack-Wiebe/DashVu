/** @vitest-environment jsdom */
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

import WidgetBoundary from "./WidgetBoundary";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const Boom = ({ message = "widget exploded" }: { message?: string }) => {
  throw new Error(message);
};

describe("WidgetBoundary", () => {
  it("renders children when nothing throws", () => {
    render(
      <WidgetBoundary>
        <div>widget body</div>
      </WidgetBoundary>
    );

    expect(screen.getByText("widget body")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows the fallback when a child throws", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    render(
      <WidgetBoundary>
        <Boom message="quota exceeded" />
      </WidgetBoundary>
    );

    const alert = screen.getByRole("alert");
    expect(alert.textContent).toContain("This widget crashed");
    expect(alert.textContent).toContain("quota exceeded");
    expect(screen.queryByText("widget body")).toBeNull();
  });

  it("recovers when Retry is clicked after the child stops throwing", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    let shouldThrow = true;
    const Flaky = () => {
      if (shouldThrow) throw new Error("transient failure");
      return <div>recovered body</div>;
    };

    render(
      <WidgetBoundary>
        <Flaky />
      </WidgetBoundary>
    );

    expect(screen.getByRole("alert")).toBeTruthy();

    shouldThrow = false;
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(screen.getByText("recovered body")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows the fallback again when the error persists across Retry", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    render(
      <WidgetBoundary>
        <Boom message="persistent failure" />
      </WidgetBoundary>
    );

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    const alert = screen.getByRole("alert");
    expect(alert.textContent).toContain("This widget crashed");
    expect(alert.textContent).toContain("persistent failure");
  });
});
