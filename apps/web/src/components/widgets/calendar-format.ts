import { format, isSameDay } from "date-fns";

export interface CalendarEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
  allDay?: boolean;
  location?: string;
  htmlLink?: string;
  eventType?: string;
  color?: string | null;
  foregroundColor?: string | null;
}

export function formatWhen(event: CalendarEvent) {
  const { start, end } = event;

  if (event.allDay) {
    return `${format(start, "EEE, MMM d")} · All day`;
  }

  const endFormat = isSameDay(start, end) ? "h:mm a" : "EEE, MMM d · h:mm a";
  return `${format(start, "EEE, MMM d · h:mm a")} – ${format(end, endFormat)}`;
}

/**
 * Time-only line for agenda rows: a side's date is shown only when it falls
 * outside the agenda day, so same-day rows read "3:04 PM – 4:00 PM" while
 * spanning events keep the dates on the spanning sides.
 */
export function formatAgendaTime(event: CalendarEvent, day: Date) {
  if (event.allDay) return "All day";

  const startPart =
    (isSameDay(event.start, day) ? "" : `${format(event.start, "EEE, MMM d")} · `) +
    format(event.start, "h:mm a");
  const endPart =
    (isSameDay(event.end, day) ? "" : `${format(event.end, "EEE, MMM d")} · `) +
    format(event.end, "h:mm a");

  return `${startPart} – ${endPart}`;
}

export function sortDayEvents(events: readonly CalendarEvent[]): CalendarEvent[] {
  return [...events].sort(
    (a, b) => a.start.getTime() - b.start.getTime() || a.end.getTime() - b.end.getTime()
  );
}
