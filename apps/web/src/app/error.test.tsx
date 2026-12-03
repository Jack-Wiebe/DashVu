/** @vitest-environment jsdom */
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

import RouteError from "./error";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("app/error", () => {
  it("renders the error message and digest", () => {
    const error = Object.assign(new Error("database unreachable"), { digest: "abc123" });

    render(<RouteError error={error} reset={() => undefined} />);

    expect(screen.getByText("database unreachable")).toBeTruthy();
    expect(screen.getByText("Error reference: abc123")).toBeTruthy();
  });

  it("falls back to a generic message when the error has none", () => {
    render(<RouteError error={new Error("")} reset={() => undefined} />);

    expect(screen.getByText("An unexpected error occurred.")).toBeTruthy();
  });

  it("calls reset when Try again is clicked", () => {
    const reset = vi.fn();

    render(<RouteError error={new Error("boom")} reset={reset} />);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(reset).toHaveBeenCalledTimes(1);
  });
});
