"use client";

import { useEffect, useMemo, useState } from "react";
import { Globe, Moon, Sun, X } from "lucide-react";
import {
  cityLabel,
  filterWorldCities,
  formatWorldClockDay,
  formatWorldClockTime,
  localTimeZone,
  worldClockBand,
  type WorldCity,
} from "@dashvu/core";

import { cn } from "@/lib/utils";
import type { WidgetComponentProps } from "@/types/widget";

import SearchCombobox from "../SearchCombobox";

const MAX_CITIES = 12;

function parseCities(settings: Record<string, unknown> | null | undefined): string[] {
  const raw = settings?.cities;
  if (!Array.isArray(raw)) return [];
  return raw.filter((value): value is string => typeof value === "string").slice(0, MAX_CITIES);
}

const WorldClockWidget: React.FC<WidgetComponentProps> = ({
  className,
  settings,
  onSettingsChange,
}) => {
  const localTz = useMemo(() => localTimeZone(), []);
  const cities = useMemo(() => parseCities(settings), [settings]);
  const hour12 = settings?.hour12 !== false;
  const [query, setQuery] = useState("");
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const handle = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(handle);
  }, []);

  const selectedTimeZones = useMemo(() => new Set([localTz, ...cities]), [cities, localTz]);
  const results = useMemo(
    () => filterWorldCities(query, selectedTimeZones),
    [query, selectedTimeZones]
  );
  const open = query.trim().length > 0 && cities.length < MAX_CITIES;

  const addCity = (city: WorldCity) => {
    if (cities.includes(city.timeZone) || city.timeZone === localTz) return;
    if (cities.length >= MAX_CITIES) return;
    onSettingsChange?.({ ...(settings ?? {}), cities: [...cities, city.timeZone] });
    setQuery("");
  };

  const removeCity = (timeZone: string) => {
    onSettingsChange?.({ ...(settings ?? {}), cities: cities.filter((tz) => tz !== timeZone) });
  };

  const toggleFormat = () => {
    onSettingsChange?.({ ...(settings ?? {}), hour12: !hour12 });
  };

  const rows = [
    { timeZone: localTz, local: true },
    ...cities.filter((tz) => tz !== localTz).map((timeZone) => ({ timeZone, local: false })),
  ];

  return (
    <div className={cn(className, "flex h-full min-h-0 flex-col gap-2")}>
      <div className="flex items-center gap-1">
        <SearchCombobox
          query={query}
          onQueryChange={setQuery}
          results={results}
          getKey={(city) => city.id}
          getLabel={(city) => `${city.city}, ${city.country}`}
          onSelect={addCity}
          open={open}
          onDismiss={() => setQuery("")}
          placeholder={cities.length >= MAX_CITIES ? "City limit reached" : "Add a city…"}
          aria-label="Search cities"
          className="min-w-0 flex-1"
          listClassName="max-h-48"
          leading={<Globe className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />}
          trailing={
            <button
              type="button"
              onClick={toggleFormat}
              aria-label="Toggle 12 or 24 hour clock"
              title="Toggle 12/24h"
              className="shrink-0 rounded border border-border px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              {hour12 ? "12h" : "24h"}
            </button>
          }
        />
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto pr-0.5">
        {rows.map(({ timeZone, local }) => {
          const label = cityLabel(timeZone);
          const band = worldClockBand(now, timeZone);
          const isDay = band === "day";
          return (
            <div
              key={timeZone}
              className={cn(
                "flex items-center gap-2 rounded-md border px-2.5 py-2 transition-colors",
                isDay
                  ? "border-amber-400/20 bg-amber-400/10"
                  : "border-indigo-400/20 bg-indigo-950/25"
              )}
            >
              {isDay ? (
                <Sun className="h-4 w-4 shrink-0 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 shrink-0 text-indigo-300" />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1">
                  <span className="truncate text-sm font-medium text-foreground">{label.city}</span>
                  {local ? (
                    <span className="rounded bg-accent px-1 text-[9px] uppercase tracking-wide text-muted-foreground">
                      Local
                    </span>
                  ) : null}
                </div>
                <p className="truncate text-[10px] text-muted-foreground">
                  {label.country ? `${label.country} · ` : ""}
                  {formatWorldClockDay(now, timeZone)}
                </p>
              </div>
              <span className="shrink-0 font-mono text-sm tabular-nums text-foreground">
                {formatWorldClockTime(now, timeZone, hour12)}
              </span>
              {!local ? (
                <button
                  type="button"
                  aria-label={`Remove ${label.city}`}
                  onClick={() => removeCity(timeZone)}
                  className="rounded p-0.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  <X className="h-3 w-3" />
                </button>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default WorldClockWidget;
