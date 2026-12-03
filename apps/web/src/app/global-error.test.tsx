/** @vitest-environment jsdom */
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

import GlobalError from "./global-error";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("app/global-error", () => {
  it("renders the error message with a Try again action", () => {
    render(<GlobalError error={new Error("root layout failed")} reset={() => undefined} />);

    expect(screen.getByText("root layout failed")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
  });

  it("calls reset when Try again is clicked", () => {
    const reset = vi.fn();

    render(<GlobalError error={new Error("boom")} reset={reset} />);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(reset).toHaveBeenCalledTimes(1);
  });
});
