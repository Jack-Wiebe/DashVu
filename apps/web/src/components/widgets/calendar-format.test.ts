import { describe, expect, it } from "vitest";

import { formatAgendaTime, formatWhen, sortDayEvents, type CalendarEvent } from "./calendar-format";

const event = (overrides: Partial<CalendarEvent>): CalendarEvent => ({
  id: "e-1",
  title: "Event",
  start: new Date(2026, 11, 1, 15, 4),
  end: new Date(2026, 11, 1, 16, 0),
  ...overrides,
});

describe("formatWhen", () => {
  it("formats a same-day timed event with one date", () => {
    expect(formatWhen(event({}))).toBe("Tue, Dec 1 · 3:04 PM – 4:00 PM");
  });

  it("formats a multi-day timed event with both dates", () => {
    const multiDay = event({
      start: new Date(2026, 10, 30, 9, 0),
      end: new Date(2026, 11, 1, 17, 0),
    });

    expect(formatWhen(multiDay)).toBe("Mon, Nov 30 · 9:00 AM – Tue, Dec 1 · 5:00 PM");
  });

  it("formats an all-day event", () => {
    const allDay = event({
      allDay: true,
      start: new Date(2026, 10, 30),
      end: new Date(2026, 11, 1),
    });

    expect(formatWhen(allDay)).toBe("Mon, Nov 30 · All day");
  });
});

describe("formatAgendaTime", () => {
  const agendaDay = new Date(2026, 11, 3);

  it("shows time only when the event stays on the agenda day", () => {
    const sameDay = event({
      start: new Date(2026, 11, 3, 15, 4),
      end: new Date(2026, 11, 3, 16, 0),
    });

    expect(formatAgendaTime(sameDay, agendaDay)).toBe("3:04 PM – 4:00 PM");
  });

  it("shows All day for all-day events", () => {
    const allDay = event({
      allDay: true,
      start: new Date(2026, 11, 3),
      end: new Date(2026, 11, 4),
    });

    expect(formatAgendaTime(allDay, agendaDay)).toBe("All day");
  });

  it("adds the date only on the side that leaves the agenda day", () => {
    const endsLater = event({
      start: new Date(2026, 11, 3, 9, 0),
      end: new Date(2026, 11, 4, 17, 0),
    });
    expect(formatAgendaTime(endsLater, agendaDay)).toBe("9:00 AM – Fri, Dec 4 · 5:00 PM");

    const startedEarlier = event({
      start: new Date(2026, 11, 2, 9, 0),
      end: new Date(2026, 11, 3, 17, 0),
    });
    expect(formatAgendaTime(startedEarlier, agendaDay)).toBe("Wed, Dec 2 · 9:00 AM – 5:00 PM");
  });
});

describe("sortDayEvents", () => {
  it("sorts by start time, then end time, without mutating the input", () => {
    const late = event({
      id: "late",
      start: new Date(2026, 11, 3, 15, 0),
      end: new Date(2026, 11, 3, 16, 0),
    });
    const early = event({
      id: "early",
      start: new Date(2026, 11, 3, 9, 0),
      end: new Date(2026, 11, 3, 10, 0),
    });
    const short = event({
      id: "short",
      start: new Date(2026, 11, 3, 9, 0),
      end: new Date(2026, 11, 3, 9, 30),
    });
    const input = [late, early, short];

    const sorted = sortDayEvents(input);

    expect(sorted.map((item) => item.id)).toEqual(["short", "early", "late"]);
    expect(input.map((item) => item.id)).toEqual(["late", "early", "short"]);
  });
});
