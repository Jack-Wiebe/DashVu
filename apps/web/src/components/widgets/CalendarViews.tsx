"use client";

import { useEffect, useState } from "react";
import { Calendar, dateFnsLocalizer, Views } from "react-big-calendar";
import type { View } from "react-big-calendar";
import { format, getDay, parse, startOfWeek } from "date-fns";
import { enUS } from "date-fns/locale";
import { ExternalLink, MapPin, X } from "lucide-react";
import "react-big-calendar/lib/css/react-big-calendar.css";

import { cn } from "@/lib/utils";

import CalendarAgenda from "./CalendarAgenda";
import { formatWhen, sortDayEvents, type CalendarEvent } from "./calendar-format";

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales: { "en-US": enUS },
});

interface CalendarViewsProps {
  events: CalendarEvent[];
  view: View;
  date: Date;
  onView: (view: View) => void;
  onNavigate: (date: Date) => void;
  className?: string;
}

const CalendarViews = ({
  events,
  view,
  date,
  onView,
  onNavigate,
  className,
}: CalendarViewsProps) => {
  const [selected, setSelected] = useState<CalendarEvent | null>(null);
  const [agenda, setAgenda] = useState<{ date: Date; events: CalendarEvent[] } | null>(null);

  useEffect(() => {
    if (!selected) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelected(null);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selected]);

  const handleView = (next: View) => {
    setSelected(null);
    setAgenda(null);
    onView(next);
  };

  const handleNavigate = (next: Date) => {
    setSelected(null);
    setAgenda(null);
    onNavigate(next);
  };

  const handleShowMore = (dayEvents: CalendarEvent[], day: Date) => {
    setSelected(null);
    setAgenda({ date: day, events: sortDayEvents(dayEvents) });
  };

  const eventPropGetter = (event: object) => {
    const { color, foregroundColor } = event as CalendarEvent;
    if (!color) return {};

    return {
      style: {
        backgroundColor: color,
        borderColor: color,
        color: foregroundColor ?? undefined,
      },
    };
  };

  return (
    <div className={cn("dashvu-calendar relative h-full overflow-hidden", className)}>
      <Calendar
        localizer={localizer}
        events={events}
        startAccessor="start"
        endAccessor="end"
        views={[Views.MONTH, Views.WEEK, Views.DAY]}
        view={view}
        date={date}
        onView={handleView}
        onNavigate={handleNavigate}
        onSelectEvent={(event: CalendarEvent) => setSelected(event)}
        eventPropGetter={eventPropGetter}
        popup={false}
        doShowMoreDrillDown={false}
        onShowMore={handleShowMore}
        style={{ height: "100%" }}
      />

      {agenda ? (
        <CalendarAgenda date={agenda.date} events={agenda.events} onClose={() => setAgenda(null)} />
      ) : null}

      {selected ? (
        <div
          className="absolute inset-0 z-20 flex items-center justify-center bg-black/50 p-3"
          onClick={() => setSelected(null)}
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Event details"
            className="max-h-full w-full max-w-xs overflow-auto rounded-md border border-border bg-card p-4 text-foreground shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-sm font-semibold">{selected.title}</h3>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setSelected(null)}
                className="shrink-0 rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-1 text-xs text-muted-foreground">{formatWhen(selected)}</p>

            {selected.location ? (
              <p className="mt-2 flex items-start gap-1.5 text-xs text-foreground/80">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{selected.location}</span>
              </p>
            ) : null}

            {selected.htmlLink ? (
              <a
                href={selected.htmlLink}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 transition-colors hover:text-emerald-300"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {selected.eventType === "task" ? "Open in Google Tasks" : "Open in Google Calendar"}
              </a>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default CalendarViews;
