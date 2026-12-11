"use client";

import { useEffect, useState } from "react";
import { format } from "date-fns";
import { ChevronLeft, ChevronRight, ExternalLink, MapPin, X } from "lucide-react";

import { formatAgendaTime, formatWhen, type CalendarEvent } from "./calendar-format";

interface CalendarAgendaProps {
  date: Date;
  events: CalendarEvent[];
  onClose: () => void;
}

const iconButtonClass =
  "rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground";

const CalendarAgenda = ({ date, events, onClose }: CalendarAgendaProps) => {
  const [index, setIndex] = useState<number | null>(null);
  const event = index === null ? null : events[index];

  useEffect(() => {
    const handleKeyDown = (keydownEvent: KeyboardEvent) => {
      if (keydownEvent.key !== "Escape") return;
      if (index !== null) setIndex(null);
      else onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [index, onClose]);

  const handleBackdrop = () => {
    if (index !== null) setIndex(null);
    else onClose();
  };

  const step = (delta: -1 | 1) => {
    if (index === null) return;
    setIndex(Math.min(Math.max(index + delta, 0), events.length - 1));
  };

  return (
    <div
      className="absolute inset-0 z-20 flex items-center justify-center bg-black/50 p-3"
      onClick={handleBackdrop}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={event ? "Event details" : "Day agenda"}
        className="max-h-full w-full max-w-xs overflow-auto rounded-md border border-border bg-card p-4 text-foreground shadow-xl"
        onClick={(clickEvent) => clickEvent.stopPropagation()}
      >
        {event ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setIndex(null)}
                className={`flex items-center gap-1 text-xs font-medium ${iconButtonClass}`}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Back
              </button>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Previous event"
                  disabled={index === 0}
                  onClick={() => step(-1)}
                  className={`${iconButtonClass} disabled:pointer-events-none disabled:opacity-40`}
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next event"
                  disabled={index === events.length - 1}
                  onClick={() => step(1)}
                  className={`${iconButtonClass} disabled:pointer-events-none disabled:opacity-40`}
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Close"
                  onClick={onClose}
                  className={iconButtonClass}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <h3 className="mt-2 text-sm font-semibold">{event.title}</h3>
            <p className="mt-1 text-xs text-muted-foreground">{formatWhen(event)}</p>

            {event.location ? (
              <p className="mt-2 flex items-start gap-1.5 text-xs text-foreground/80">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{event.location}</span>
              </p>
            ) : null}

            {event.htmlLink ? (
              <a
                href={event.htmlLink}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 transition-colors hover:text-emerald-300"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {event.eventType === "task" ? "Open in Google Tasks" : "Open in Google Calendar"}
              </a>
            ) : null}
          </>
        ) : (
          <>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">{format(date, "EEEE, MMM d")}</h3>
              <button
                type="button"
                aria-label="Close"
                onClick={onClose}
                className={iconButtonClass}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ul className="mt-2 flex flex-col gap-1">
              {events.map((item, itemIndex) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => setIndex(itemIndex)}
                    className="w-full rounded p-2 text-left transition-colors hover:bg-accent"
                  >
                    <span className="block text-sm font-medium">{item.title}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {formatAgendaTime(item, date)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
};

export default CalendarAgenda;
