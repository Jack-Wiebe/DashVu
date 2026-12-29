"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, Plus, Settings, Trash2, X } from "lucide-react";
import {
  addDaysToKey,
  formatCountdown,
  formatCountdownDate,
  localDateKey,
  validCountdownDateKey,
  type CountdownItem,
} from "@dashvu/core";
import { countdownSettingsSchema } from "@dashvu/validators";

import { useOnClickOutside } from "@/hooks/use-on-click-outside";
import { cn, menuSurfaceClass } from "@/lib/utils";
import type { WidgetComponentProps } from "@/types/widget";

const MAX_ITEMS = 8;

function newId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function parseItems(settings: Record<string, unknown> | null | undefined): CountdownItem[] {
  const parsed = countdownSettingsSchema.safeParse(settings ?? {});
  if (!parsed.success) return [];
  return (parsed.data.items ?? []).map((item) => ({ ...item }));
}

const inputClass =
  "min-w-0 flex-1 rounded border border-border bg-card px-2 py-1 text-xs text-foreground outline-none focus:border-ring";

const CountdownWidget: React.FC<WidgetComponentProps> = ({
  className,
  settings,
  onSettingsChange,
}) => {
  const items = useMemo(() => parseItems(settings), [settings]);
  const [today, setToday] = useState(() => localDateKey());
  const [editing, setEditing] = useState(false);
  const [drafts, setDrafts] = useState<CountdownItem[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);

  useOnClickOutside(rootRef, () => setEditing(false));

  useEffect(() => {
    const handle = window.setInterval(() => {
      const next = localDateKey();
      setToday((current) => (current === next ? current : next));
    }, 30_000);
    return () => window.clearInterval(handle);
  }, []);

  useEffect(() => {
    if (!editing) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setEditing(false);
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [editing]);

  const openEditor = () => {
    setDrafts(items.map((item) => ({ ...item })));
    setEditing(true);
  };

  const save = () => {
    const cleaned = drafts
      .map((item) => ({ ...item, label: item.label.trim() }))
      .filter((item) => item.label.length > 0 && validCountdownDateKey(item.date));
    onSettingsChange?.({ ...(settings ?? {}), items: cleaned });
    setEditing(false);
  };

  const tomorrow = addDaysToKey(today, 1);

  return (
    <div ref={rootRef} className={cn(className, "relative flex h-full min-h-0 flex-col gap-2")}>
      <div className="flex items-center justify-between gap-1">
        <span className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
          <CalendarDays className="h-3.5 w-3.5" />
          Countdowns
        </span>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            aria-label="Add countdown"
            title="Add countdown"
            onClick={() => {
              setDrafts((current) =>
                current.length >= MAX_ITEMS
                  ? current
                  : [...current, { id: newId(), label: "", date: tomorrow }]
              );
              setEditing(true);
            }}
            className="rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label="Countdown settings"
            title="Edit countdowns"
            onClick={openEditor}
            className="rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <Settings className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto pr-0.5">
        {items.length === 0 ? (
          <p className="m-auto px-2 text-center text-xs text-muted-foreground">
            No countdowns yet. Add one to count down to a date.
          </p>
        ) : (
          items.map((item) => {
            const days = validCountdownDateKey(item.date)
              ? formatCountdown(item.date, today)
              : "Invalid date";
            const upcoming = item.date >= today;
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-md border border-border bg-muted/30 px-2.5 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">{item.label}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {formatCountdownDate(item.date)}
                  </p>
                </div>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium",
                    item.date === today
                      ? "bg-primary/20 text-primary"
                      : upcoming
                        ? "bg-accent text-foreground"
                        : "text-muted-foreground"
                  )}
                >
                  {days}
                </span>
              </div>
            );
          })
        )}
      </div>

      {editing ? (
        <div
          className={cn(
            "absolute inset-1 z-30 flex flex-col gap-2 overflow-y-auto p-2",
            menuSurfaceClass
          )}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-foreground">Edit countdowns</span>
            <button
              type="button"
              aria-label="Close countdown settings"
              onClick={() => setEditing(false)}
              className="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex flex-col gap-1.5">
            {drafts.map((item) => (
              <div key={item.id} className="flex items-center gap-1">
                <input
                  value={item.label}
                  placeholder="Label"
                  maxLength={60}
                  onChange={(event) =>
                    setDrafts((current) =>
                      current.map((entry) =>
                        entry.id === item.id ? { ...entry, label: event.target.value } : entry
                      )
                    )
                  }
                  className={inputClass}
                />
                <input
                  type="date"
                  value={item.date}
                  onChange={(event) =>
                    setDrafts((current) =>
                      current.map((entry) =>
                        entry.id === item.id ? { ...entry, date: event.target.value } : entry
                      )
                    )
                  }
                  className="rounded border border-border bg-card px-1.5 py-1 text-xs text-foreground outline-none focus:border-ring"
                />
                <button
                  type="button"
                  aria-label={`Remove ${item.label || "countdown"}`}
                  onClick={() =>
                    setDrafts((current) => current.filter((entry) => entry.id !== item.id))
                  }
                  className="rounded p-1 text-muted-foreground hover:bg-red-600/20 hover:text-red-400"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>

          <div className="mt-auto flex items-center justify-between">
            <button
              type="button"
              disabled={drafts.length >= MAX_ITEMS}
              onClick={() =>
                setDrafts((current) =>
                  current.length >= MAX_ITEMS
                    ? current
                    : [...current, { id: newId(), label: "", date: tomorrow }]
                )
              }
              className="flex items-center gap-1 rounded border border-border px-2 py-1 text-[11px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-40"
            >
              <Plus className="h-3 w-3" />
              Add
            </button>
            <button
              type="button"
              onClick={save}
              className="rounded border border-ring bg-accent px-2 py-1 text-[11px] font-medium text-foreground transition-colors hover:bg-accent/80"
            >
              Save
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default CountdownWidget;
