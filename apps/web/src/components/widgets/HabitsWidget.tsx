"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Check, Flame, Pencil, Plus, Settings, Trash2 } from "lucide-react";
import {
  addDaysToKey,
  buildHabitHeatmap,
  currentWeekCount,
  dailyHabitStreak,
  habitBestStreak,
  habitCompletionRate,
  HABIT_COLOR_PALETTE,
  heatmapMonthLabels,
  heatmapWeeksForWidth,
  localDateKey,
  resolveHabitColor,
  selectVisibleHabitIds,
  weeklyHabitStreak,
  type HabitCadence,
} from "@dashvu/core";

import { useToast } from "@/hooks/use-toast";
import { trpc } from "@/lib/trpc/client";
import { cn } from "@/lib/utils";
import type { WidgetComponentProps } from "@/types/widget";

interface HabitView {
  id: string;
  name: string;
  cadence: HabitCadence;
  targetPerWeek: number | null;
  color: string | null;
  checkins: string[];
}

type HabitTab = "today" | "streaks" | "history";

const inputClass =
  "min-w-0 flex-1 rounded border border-border bg-card px-2 py-1 text-xs text-foreground outline-none focus:border-ring";

const TABS: Array<{ id: HabitTab; label: string }> = [
  { id: "today", label: "Today" },
  { id: "streaks", label: "Streaks" },
  { id: "history", label: "History" },
];

function lastSevenDays(todayKey: string): string[] {
  return Array.from({ length: 7 }, (_, index) => addDaysToKey(todayKey, index - 6));
}

function hexWithAlpha(hex: string, alpha: string): string {
  return /^#[0-9a-f]{6}$/i.test(hex) ? `${hex}${alpha}` : hex;
}

const HabitsWidget: React.FC<WidgetComponentProps> = ({
  className,
  settings,
  onSettingsChange,
}) => {
  const { toast } = useToast();
  const utils = trpc.useUtils();
  const todayKey = localDateKey();
  const fromKey = useMemo(() => addDaysToKey(todayKey, -26 * 7), [todayKey]);

  const query = trpc.habits.list.useQuery({ from: fromKey });
  const allHabits = useMemo<HabitView[]>(() => (query.data ?? []) as HabitView[], [query.data]);

  const configuredIds = useMemo(() => {
    const raw = settings?.habitIds;
    return Array.isArray(raw)
      ? raw.filter((value): value is string => typeof value === "string")
      : undefined;
  }, [settings?.habitIds]);

  const visibleIds = useMemo(
    () =>
      selectVisibleHabitIds(
        configuredIds,
        allHabits.map((habit) => habit.id)
      ),
    [allHabits, configuredIds]
  );
  const visibleHabits = useMemo(
    () => allHabits.filter((habit) => visibleIds.includes(habit.id)),
    [allHabits, visibleIds]
  );

  const createHabit = trpc.habits.create.useMutation();
  const updateHabit = trpc.habits.update.useMutation();
  const removeHabit = trpc.habits.remove.useMutation();
  const toggleCheckin = trpc.habits.toggleCheckin.useMutation();

  const [tab, setTab] = useState<HabitTab>("today");
  const [manageOpen, setManageOpen] = useState(false);
  const [heatWidth, setHeatWidth] = useState(260);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [cadence, setCadence] = useState<HabitCadence>("daily");
  const [target, setTarget] = useState("3");
  const [color, setColor] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [showDaily, setShowDaily] = useState(true);
  const [showWeekly, setShowWeekly] = useState(true);
  const [historyIds, setHistoryIds] = useState<string[] | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = rootRef.current;
    if (!element) return;
    const measure = () => setHeatWidth(element.clientWidth);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const weeks = heatmapWeeksForWidth(heatWidth, 12, 3);
  const weekDates = lastSevenDays(todayKey);

  const updateVisibility = (habitId: string) => {
    const allIds = allHabits.map((habit) => habit.id);
    const current = configuredIds ?? allIds;
    const next = current.includes(habitId)
      ? current.filter((id) => id !== habitId)
      : [...current, habitId];
    const nextSettings = { ...(settings ?? {}) };
    const allSelected = next.length === allIds.length && allIds.every((id) => next.includes(id));
    if (allSelected) delete nextSettings.habitIds;
    else nextSettings.habitIds = next;
    onSettingsChange?.(nextSettings);
  };

  const toggle = async (habit: HabitView, date: string) => {
    const currentlyChecked = habit.checkins.includes(date);
    utils.habits.list.setData({ from: fromKey }, (prev) =>
      prev?.map((entry) =>
        entry.id === habit.id
          ? {
              ...entry,
              checkins: currentlyChecked
                ? entry.checkins.filter((value) => value !== date)
                : [...entry.checkins, date].sort(),
            }
          : entry
      )
    );
    try {
      await toggleCheckin.mutateAsync({ habitId: habit.id, date });
    } catch {
      toast({ variant: "destructive", title: "Could not update check-in" });
      await utils.habits.list.invalidate();
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setCadence("daily");
    setTarget("3");
    setColor(null);
  };

  const openAdd = () => {
    resetForm();
    setManageOpen(true);
  };

  const openManage = () => {
    resetForm();
    setDeletingId(null);
    setManageOpen(true);
  };

  const submitHabit = async () => {
    const trimmed = name.trim();
    if (!trimmed || saving) return;
    const targetValue = Math.min(7, Math.max(1, Number(target) || 1));
    setSaving(true);
    try {
      if (editingId) {
        await updateHabit.mutateAsync({
          id: editingId,
          name: trimmed,
          cadence,
          targetPerWeek: cadence === "weekly" ? targetValue : undefined,
          color,
        });
        resetForm();
      } else {
        const created = await createHabit.mutateAsync({
          name: trimmed,
          cadence,
          targetPerWeek: cadence === "weekly" ? targetValue : undefined,
          color,
        });
        if (configuredIds) {
          onSettingsChange?.({
            ...(settings ?? {}),
            habitIds: [...configuredIds, created.id],
          });
        }
        resetForm();
      }
      await utils.habits.list.invalidate();
    } catch {
      toast({ variant: "destructive", title: "Could not save habit" });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async (habitId: string) => {
    try {
      await removeHabit.mutateAsync({ id: habitId });
      if (configuredIds) {
        onSettingsChange?.({
          ...(settings ?? {}),
          habitIds: configuredIds.filter((id) => id !== habitId),
        });
      }
      setDeletingId(null);
      if (editingId === habitId) resetForm();
      await utils.habits.list.invalidate();
    } catch {
      toast({ variant: "destructive", title: "Could not delete habit" });
    }
  };

  const doneToday = visibleHabits.filter((habit) => habit.checkins.includes(todayKey)).length;
  const progressPct =
    visibleHabits.length > 0 ? Math.round((doneToday / visibleHabits.length) * 100) : 0;

  const historySelected = historyIds ?? visibleIds;
  const historyFiltered = visibleHabits.filter((habit) => {
    if (!historySelected.includes(habit.id)) return false;
    return habit.cadence === "weekly" ? showWeekly : showDaily;
  });
  const dailyHistory = historyFiltered.filter((habit) => habit.cadence !== "weekly");
  const weeklyHistory = historyFiltered.filter((habit) => habit.cadence === "weekly");

  const toggleHistoryHabit = (habitId: string) => {
    setHistoryIds(
      historySelected.includes(habitId)
        ? historySelected.filter((id) => id !== habitId)
        : [...historySelected, habitId]
    );
  };

  const renderHeatmap = (habit: HabitView, accent: string) => {
    const checked = new Set(habit.checkins);
    const heatmap = buildHabitHeatmap(todayKey, weeks, checked);
    const monthMap = new Map(
      heatmapMonthLabels(heatmap).map((entry) => [entry.weekIndex, entry.label])
    );
    return (
      <div className="mt-1.5 overflow-x-auto">
        <div className="inline-block">
          <div className="flex gap-[3px] pl-[18px] text-[9px] text-muted-foreground">
            {heatmap.map((week, index) => (
              <div key={week.weekStart} className="relative h-3 w-[12px] shrink-0">
                {monthMap.has(index) ? (
                  <span className="absolute left-0 top-0 whitespace-nowrap">
                    {monthMap.get(index)}
                  </span>
                ) : null}
              </div>
            ))}
          </div>
          <div className="flex gap-[3px]">
            <div className="flex flex-col gap-[3px] pr-0.5 text-[8px] text-muted-foreground">
              {["M", "", "W", "", "F", "", "S"].map((label, index) => (
                <div key={index} className="flex h-[12px] w-3 items-center justify-end">
                  {label}
                </div>
              ))}
            </div>
            {heatmap.map((week) => (
              <div key={week.weekStart} className="flex flex-col gap-[3px]">
                {week.days.map((day) => (
                  <div
                    key={day.date}
                    title={`${day.date}${day.checked ? " · done" : ""}`}
                    aria-label={`${day.date}${day.checked ? " done" : ""}`}
                    className={cn(
                      "h-[12px] w-[12px] rounded-[2px] border border-border/60 bg-muted/60",
                      day.today && "ring-1 ring-ring",
                      day.future && "opacity-30"
                    )}
                    style={
                      day.checked ? { backgroundColor: accent, borderColor: accent } : undefined
                    }
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderHistoryCard = (habit: HabitView) => {
    const accent = resolveHabitColor(habit.id, habit.color);
    const checked = new Set(habit.checkins);
    const current =
      habit.cadence === "weekly"
        ? weeklyHabitStreak(checked, todayKey, habit.targetPerWeek ?? 1)
        : dailyHabitStreak(checked, todayKey);
    const best = habitBestStreak(checked, habit.cadence, habit.targetPerWeek ?? 1);
    const rate = habitCompletionRate(
      checked,
      todayKey,
      habit.cadence === "weekly" ? 28 : 30,
      habit.cadence === "weekly" ? (habit.targetPerWeek ?? 1) : null
    );
    return (
      <div key={habit.id} className="rounded-md border border-border bg-muted/25 px-2.5 py-2">
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: accent }} />
          <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
            {habit.name}
          </span>
          <span className="shrink-0 text-[10px] text-muted-foreground">
            {habit.cadence === "weekly" ? `${habit.targetPerWeek ?? 1}×/wk` : "Daily"}
          </span>
        </div>
        {renderHeatmap(habit, accent)}
        <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] text-muted-foreground">
          <span>
            Current <strong className="text-foreground">{current}</strong>
          </span>
          <span>
            Best <strong className="text-foreground">{best}</strong>
          </span>
          <span>
            {habit.cadence === "weekly" ? "4-week" : "30-day"}{" "}
            <strong className="text-foreground">{rate}%</strong>
          </span>
        </div>
      </div>
    );
  };

  if (manageOpen) {
    const previewColor = color ?? (editingId ? resolveHabitColor(editingId) : undefined);
    return (
      <div ref={rootRef} className={cn(className, "flex h-full min-h-0 flex-col gap-2")}>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              resetForm();
              setDeletingId(null);
              setManageOpen(false);
            }}
            className="flex items-center gap-1 rounded px-1.5 py-1 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </button>
          <span className="text-xs font-semibold text-foreground">Manage habits</span>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-0.5">
          <p className="text-[10px] text-muted-foreground">
            {configuredIds
              ? "Showing selected habits for this widget."
              : "Showing all habits — uncheck any to customize this widget."}
          </p>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              void submitHabit();
            }}
            className="flex flex-col gap-1.5 rounded border border-border bg-muted/30 p-2"
          >
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Habit name"
              aria-label="Habit name"
              maxLength={60}
              className={inputClass}
            />
            <div className="flex items-center gap-1">
              <select
                value={cadence}
                onChange={(event) => setCadence(event.target.value as HabitCadence)}
                aria-label="Habit cadence"
                className="rounded border border-border bg-card px-1.5 py-1 text-xs text-foreground outline-none focus:border-ring"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
              </select>
              {cadence === "weekly" ? (
                <label className="flex items-center gap-1 text-[10px] text-muted-foreground">
                  <input
                    type="number"
                    min={1}
                    max={7}
                    value={target}
                    onChange={(event) => setTarget(event.target.value)}
                    aria-label="Target per week"
                    className="w-12 rounded border border-border bg-card px-1 py-1 text-xs text-foreground outline-none focus:border-ring"
                  />
                  ×/week
                </label>
              ) : null}
              <button
                type="submit"
                disabled={!name.trim() || saving}
                className="ml-auto rounded border border-ring bg-accent px-2 py-1 text-[11px] font-medium text-foreground transition-colors hover:bg-accent/80 disabled:opacity-40"
              >
                {editingId ? "Save" : "Add"}
              </button>
              {editingId ? (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded border border-border px-2 py-1 text-[11px] text-muted-foreground hover:bg-accent hover:text-foreground"
                >
                  Cancel
                </button>
              ) : null}
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-muted-foreground">Color</span>
              <button
                type="button"
                aria-label="Auto color"
                title="Auto color"
                onClick={() => setColor(null)}
                className={cn(
                  "h-4 w-4 rounded-full border border-dashed border-muted-foreground",
                  color === null && "ring-2 ring-ring"
                )}
              />
              {HABIT_COLOR_PALETTE.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  aria-label={`Color ${swatch}`}
                  onClick={() => setColor(swatch)}
                  className={cn(
                    "h-4 w-4 rounded-full border border-border",
                    color === swatch && "ring-2 ring-ring"
                  )}
                  style={{ backgroundColor: swatch }}
                />
              ))}
              <input
                type="color"
                aria-label="Custom color"
                value={previewColor ?? "#0ea5e9"}
                onChange={(event) => setColor(event.target.value)}
                className="h-5 w-5 cursor-pointer rounded border border-border bg-transparent p-0"
              />
            </div>
          </form>

          <ul className="flex flex-col gap-1">
            {allHabits.map((habit) => (
              <li
                key={habit.id}
                className="flex flex-col gap-1 rounded border border-border bg-muted/20 px-1.5 py-1"
              >
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={`Toggle ${habit.name} visibility`}
                    onClick={() => updateVisibility(habit.id)}
                    className={cn(
                      "flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors",
                      visibleIds.includes(habit.id)
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border hover:border-ring"
                    )}
                  >
                    {visibleIds.includes(habit.id) ? <Check className="h-3 w-3" /> : null}
                  </button>
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: resolveHabitColor(habit.id, habit.color) }}
                  />
                  <span className="min-w-0 flex-1 truncate text-xs text-foreground">
                    {habit.name}
                  </span>
                  <span className="shrink-0 text-[10px] text-muted-foreground">
                    {habit.cadence === "weekly" ? `${habit.targetPerWeek ?? 1}×/wk` : "daily"}
                  </span>
                  <button
                    type="button"
                    aria-label={`Edit ${habit.name}`}
                    onClick={() => {
                      setEditingId(habit.id);
                      setName(habit.name);
                      setCadence(habit.cadence);
                      setTarget(String(habit.targetPerWeek ?? 3));
                      setColor(habit.color);
                      setDeletingId(null);
                    }}
                    className="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${habit.name}`}
                    onClick={() => setDeletingId(habit.id)}
                    className="rounded p-0.5 text-muted-foreground hover:bg-red-600/20 hover:text-red-400"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
                {deletingId === habit.id ? (
                  <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                    <span className="flex-1">Delete everywhere?</span>
                    <button
                      type="button"
                      onClick={() => void confirmDelete(habit.id)}
                      className="rounded bg-red-600/20 px-1.5 py-0.5 font-medium text-red-400 hover:bg-red-600/30"
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingId(null)}
                      className="rounded border border-border px-1.5 py-0.5 hover:bg-accent"
                    >
                      Cancel
                    </button>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  }

  return (
    <div ref={rootRef} className={cn(className, "flex h-full min-h-0 flex-col gap-2")}>
      <div className="flex items-center justify-between gap-1">
        <div className="flex flex-wrap items-center gap-0.5 rounded-md bg-muted/60 p-0.5">
          {TABS.map((entry) => (
            <button
              key={entry.id}
              type="button"
              aria-pressed={tab === entry.id}
              onClick={() => setTab(entry.id)}
              className={cn(
                "rounded px-2 py-1 text-[11px] font-medium transition-colors",
                tab === entry.id
                  ? "bg-accent text-foreground"
                  : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
              )}
            >
              {entry.label}
            </button>
          ))}
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            aria-label="Add habit"
            title="Add habit"
            onClick={openAdd}
            className="rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label="Manage habits"
            title="Manage habits"
            onClick={openManage}
            className="rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <Settings className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {tab === "today" ? (
        <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-0.5">
          {visibleHabits.length === 0 ? (
            <p className="m-auto px-2 text-center text-xs text-muted-foreground">
              {allHabits.length === 0
                ? "No habits yet. Add one to start tracking."
                : "No habits selected for this widget. Open Manage habits to choose some."}
            </p>
          ) : (
            <>
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                  <span>{todayKey}</span>
                  <span>
                    {doneToday} of {visibleHabits.length} done
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              {visibleHabits.map((habit) => {
                const accent = resolveHabitColor(habit.id, habit.color);
                const checked = new Set(habit.checkins);
                const done = checked.has(todayKey);
                const streak =
                  habit.cadence === "weekly"
                    ? weeklyHabitStreak(checked, todayKey, habit.targetPerWeek ?? 1)
                    : dailyHabitStreak(checked, todayKey);
                const weekCount = currentWeekCount(checked, todayKey);
                return (
                  <div
                    key={habit.id}
                    className="flex items-center gap-2 rounded-md border border-border bg-muted/25 px-2 py-2"
                  >
                    <button
                      type="button"
                      aria-label={
                        done ? `Uncheck ${habit.name} for today` : `Check ${habit.name} for today`
                      }
                      onClick={() => void toggle(habit, todayKey)}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 transition-all"
                      style={{
                        borderColor: accent,
                        backgroundColor: done ? accent : "transparent",
                      }}
                    >
                      {done ? <Check className="h-4 w-4 text-white" /> : null}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                          {habit.name}
                        </span>
                        <span className="flex shrink-0 items-center gap-0.5 text-[10px] text-muted-foreground">
                          <Flame className="h-3 w-3" style={{ color: accent }} />
                          {streak}
                          {habit.cadence === "weekly"
                            ? ` wk · ${weekCount}/${habit.targetPerWeek ?? 1}`
                            : " d"}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-1.5">
                        <span className="shrink-0 text-[9px] uppercase tracking-wide text-muted-foreground">
                          {habit.cadence === "weekly" ? `${habit.targetPerWeek ?? 1}×/wk` : "daily"}
                        </span>
                        <div className="flex items-center gap-1">
                          {weekDates.map((date) => {
                            const dayChecked = checked.has(date);
                            return (
                              <button
                                key={date}
                                type="button"
                                title={date}
                                aria-label={`${habit.name} ${date}${dayChecked ? " done" : ""}`}
                                onClick={() => void toggle(habit, date)}
                                className="flex h-4 w-4 items-center justify-center rounded-full"
                              >
                                <span
                                  className={cn(
                                    "h-2 w-2 rounded-full transition-colors",
                                    !dayChecked && "bg-muted",
                                    date === todayKey && "ring-1 ring-ring"
                                  )}
                                  style={dayChecked ? { backgroundColor: accent } : undefined}
                                />
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>
      ) : null}

      {tab === "streaks" ? (
        <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-0.5">
          {visibleHabits.length === 0 ? (
            <p className="m-auto px-2 text-center text-xs text-muted-foreground">
              No habits to show.
            </p>
          ) : (
            visibleHabits.map((habit) => {
              const accent = resolveHabitColor(habit.id, habit.color);
              const checked = new Set(habit.checkins);
              const done = checked.has(todayKey);
              const streak =
                habit.cadence === "weekly"
                  ? weeklyHabitStreak(checked, todayKey, habit.targetPerWeek ?? 1)
                  : dailyHabitStreak(checked, todayKey);
              const weekCount = currentWeekCount(checked, todayKey);
              return (
                <div
                  key={habit.id}
                  className="flex items-center gap-3 rounded-md border border-border bg-muted/25 px-3 py-2.5"
                >
                  <button
                    type="button"
                    aria-label={
                      done ? `Uncheck ${habit.name} for today` : `Check ${habit.name} for today`
                    }
                    onClick={() => void toggle(habit, todayKey)}
                    className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-4 transition-all active:scale-95"
                    style={{
                      borderColor: accent,
                      backgroundColor: done ? accent : hexWithAlpha(accent, "1f"),
                    }}
                  >
                    {done ? (
                      <Check className="h-6 w-6 text-white" />
                    ) : (
                      <Flame className="h-5 w-5" style={{ color: accent }} />
                    )}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">{habit.name}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {habit.cadence === "weekly"
                        ? `${habit.targetPerWeek ?? 1}×/week · ${weekCount} this week`
                        : "Daily"}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <div
                      className="text-2xl font-semibold leading-none tabular-nums"
                      style={{ color: accent }}
                    >
                      {streak}
                    </div>
                    <div className="mt-0.5 text-[9px] uppercase tracking-wide text-muted-foreground">
                      {habit.cadence === "weekly" ? "wk streak" : "day streak"}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : null}

      {tab === "history" ? (
        <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-0.5">
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              aria-pressed={showDaily}
              onClick={() => setShowDaily((value) => !value)}
              className={cn(
                "rounded-full border px-2 py-0.5 text-[10px] font-medium transition-colors",
                showDaily
                  ? "border-primary/50 bg-primary/15 text-foreground"
                  : "border-border text-muted-foreground hover:bg-accent"
              )}
            >
              Daily
            </button>
            <button
              type="button"
              aria-pressed={showWeekly}
              onClick={() => setShowWeekly((value) => !value)}
              className={cn(
                "rounded-full border px-2 py-0.5 text-[10px] font-medium transition-colors",
                showWeekly
                  ? "border-primary/50 bg-primary/15 text-foreground"
                  : "border-border text-muted-foreground hover:bg-accent"
              )}
            >
              Weekly
            </button>
          </div>

          {visibleHabits.length === 0 ? (
            <p className="m-auto px-2 text-center text-xs text-muted-foreground">
              No habits to show.
            </p>
          ) : (
            <>
              {dailyHistory.length === 0 && weeklyHistory.length === 0 ? (
                <p className="m-auto px-2 text-center text-xs text-muted-foreground">
                  Select at least one habit to view its history.
                </p>
              ) : null}

              {dailyHistory.length > 0 ? (
                <div className="flex flex-col gap-1.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Daily
                  </span>
                  {dailyHistory.map(renderHistoryCard)}
                </div>
              ) : null}

              {weeklyHistory.length > 0 ? (
                <div className="flex flex-col gap-1.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Weekly
                  </span>
                  {weeklyHistory.map(renderHistoryCard)}
                </div>
              ) : null}

              <div className="flex flex-col gap-1 rounded-md border border-border bg-muted/20 p-1.5">
                <span className="text-[10px] font-medium text-muted-foreground">Show habits</span>
                <div className="flex flex-wrap gap-1">
                  {visibleHabits.map((habit) => {
                    const accent = resolveHabitColor(habit.id, habit.color);
                    const selected = historySelected.includes(habit.id);
                    return (
                      <button
                        key={habit.id}
                        type="button"
                        aria-label={`Show ${habit.name} history`}
                        aria-pressed={selected}
                        onClick={() => toggleHistoryHabit(habit.id)}
                        className={cn(
                          "flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] transition-colors",
                          selected
                            ? "border-ring bg-accent text-foreground"
                            : "border-border text-muted-foreground hover:bg-accent/60"
                        )}
                      >
                        <span
                          className={cn(
                            "flex h-3 w-3 items-center justify-center rounded-sm border",
                            selected
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border"
                          )}
                        >
                          {selected ? <Check className="h-2.5 w-2.5" /> : null}
                        </span>
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: accent }}
                        />
                        <span className="max-w-[90px] truncate">{habit.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
};

export default HabitsWidget;
