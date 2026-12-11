/** @vitest-environment jsdom */
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

import CalendarAgenda from "./CalendarAgenda";
import type { CalendarEvent } from "./calendar-format";

afterEach(cleanup);

const day = new Date(2026, 11, 3);

const events: CalendarEvent[] = [
  {
    id: "a",
    title: "Standup",
    start: new Date(2026, 11, 3, 9, 0),
    end: new Date(2026, 11, 3, 9, 30),
  },
  {
    id: "b",
    title: "Design review",
    start: new Date(2026, 11, 3, 15, 4),
    end: new Date(2026, 11, 3, 16, 0),
    location: "Room 4",
  },
  { id: "c", title: "Ship day", allDay: true, start: new Date(2026, 11, 3), end: day },
];

const setup = (onClose = vi.fn()) => {
  const utils = render(<CalendarAgenda date={day} events={events} onClose={onClose} />);
  return { onClose, ...utils };
};

describe("CalendarAgenda", () => {
  it("renders the day heading and one row per event", () => {
    setup();

    expect(screen.getByRole("dialog", { name: "Day agenda" })).toBeTruthy();
    expect(screen.getByText("Thursday, Dec 3")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Standup/ }).textContent).toContain(
      "9:00 AM – 9:30 AM"
    );
    expect(screen.getByRole("button", { name: /Design review/ }).textContent).toContain(
      "3:04 PM – 4:00 PM"
    );
    expect(screen.getByRole("button", { name: /Ship day/ }).textContent).toContain("All day");
  });

  it("swaps to the detail pane when a row is clicked", () => {
    setup();

    fireEvent.click(screen.getByRole("button", { name: /Design review/ }));

    expect(screen.queryByText("Thursday, Dec 3")).toBeNull();
    expect(screen.getByRole("dialog", { name: "Event details" })).toBeTruthy();
    expect(screen.getByText("Design review")).toBeTruthy();
    expect(screen.getByText("Thu, Dec 3 · 3:04 PM – 4:00 PM")).toBeTruthy();
    expect(screen.getByText("Room 4")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Back" })).toBeTruthy();
  });

  it("steps through the day's events with prev/next, disabled at the ends", () => {
    setup();

    fireEvent.click(screen.getByRole("button", { name: /Standup/ }));

    expect(
      (screen.getByRole("button", { name: "Previous event" }) as HTMLButtonElement).disabled
    ).toBe(true);
    expect((screen.getByRole("button", { name: "Next event" }) as HTMLButtonElement).disabled).toBe(
      false
    );

    fireEvent.click(screen.getByRole("button", { name: "Next event" }));
    expect(screen.getByText("Design review")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Next event" }));
    expect(screen.getByText("Ship day")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Next event" }) as HTMLButtonElement).disabled).toBe(
      true
    );

    fireEvent.click(screen.getByRole("button", { name: "Previous event" }));
    expect(screen.getByText("Design review")).toBeTruthy();
  });

  it("returns to the list with the Back button", () => {
    setup();

    fireEvent.click(screen.getByRole("button", { name: /Ship day/ }));
    fireEvent.click(screen.getByRole("button", { name: "Back" }));

    expect(screen.getByRole("dialog", { name: "Day agenda" })).toBeTruthy();
    expect(screen.getByText("Thursday, Dec 3")).toBeTruthy();
  });

  it("closes from the list with Close, the backdrop, and Escape", () => {
    const { onClose, container } = setup();

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(container.querySelector('[role="presentation"]') as Element);
    expect(onClose).toHaveBeenCalledTimes(2);

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it("steps back from detail to list on Escape and backdrop before closing", () => {
    const { onClose, container } = setup();

    fireEvent.click(screen.getByRole("button", { name: /Standup/ }));

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.getByRole("dialog", { name: "Day agenda" })).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: /Standup/ }));
    fireEvent.click(container.querySelector('[role="presentation"]') as Element);
    expect(screen.getByRole("dialog", { name: "Day agenda" })).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
