"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Settings, X } from "lucide-react";
import {
  focusModeDurationMs,
  formatFocusMs,
  parseFocusTimerSettings,
  pauseFocusTimer,
  resetFocusTimer,
  startFocusTimer,
  tickFocusTimer,
  type FocusTimerState,
} from "@dashvu/core";

import { useOnClickOutside } from "@/hooks/use-on-click-outside";
import { useToast } from "@/hooks/use-toast";
import { cn, menuSurfaceClass } from "@/lib/utils";
import type { WidgetComponentProps } from "@/types/widget";

function playChime() {
  try {
    const AudioCtor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;
    const context = new AudioCtor();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = 880;
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.12, context.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.5);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.52);
    window.setTimeout(() => void context.close().catch(() => undefined), 700);
  } catch {
    // Audio is best-effort (autoplay policies can block it).
  }
}

const FocusTimerWidget: React.FC<WidgetComponentProps> = ({
  className,
  settings,
  onSettingsChange,
}) => {
  const { toast } = useToast();
  const [timer, setTimer] = useState<FocusTimerState>(() => parseFocusTimerSettings(settings));
  const [now, setNow] = useState(() => Date.now());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [draftWork, setDraftWork] = useState("25");
  const [draftBreak, setDraftBreak] = useState("5");
  const rootRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef(timer);
  const settingsRef = useRef(settings);
  const onSettingsChangeRef = useRef(onSettingsChange);
  const toastRef = useRef(toast);
  settingsRef.current = settings;
  onSettingsChangeRef.current = onSettingsChange;
  toastRef.current = toast;
  timerRef.current = timer;

  const commit = useCallback((next: FocusTimerState) => {
    timerRef.current = next;
    setTimer(next);
    onSettingsChangeRef.current?.({
      ...(settingsRef.current ?? {}),
      workMin: next.workMin,
      breakMin: next.breakMin,
      status: next.status,
      mode: next.mode,
      endsAt: next.endsAt,
      remainingMs: next.remainingMs,
    });
  }, []);

  useOnClickOutside(rootRef, () => setSettingsOpen(false));

  useEffect(() => {
    if (!settingsOpen) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSettingsOpen(false);
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [settingsOpen]);

  useEffect(() => {
    if (timer.status !== "running") return;
    const handle = window.setInterval(() => {
      const current = timerRef.current;
      if (current.status !== "running" || current.endsAt === null) return;
      const time = Date.now();
      const result = tickFocusTimer(current, time);
      if (result.completed) {
        const finishedMode = current.mode;
        playChime();
        const title = finishedMode === "work" ? "Focus complete" : "Break complete";
        const description =
          finishedMode === "work" ? "Time for a break." : "Ready for another focus session.";
        if (typeof Notification !== "undefined" && Notification.permission === "granted") {
          try {
            new Notification(title, { body: description });
          } catch {
            // Ignore notification construction failures.
          }
        }
        toastRef.current({ title, description });
        commit(result.state);
      } else {
        setNow(time);
      }
    }, 250);
    return () => window.clearInterval(handle);
  }, [commit, timer.status]);

  const full = focusModeDurationMs(timer.mode, timer.workMin, timer.breakMin);
  const remaining =
    timer.status === "running" && timer.endsAt !== null
      ? Math.max(0, timer.endsAt - now)
      : timer.remainingMs;
  const progress = Math.min(1, Math.max(0, 1 - remaining / Math.max(1, full)));
  const radius = 42;
  const circumference = 2 * Math.PI * radius;

  const start = () => {
    if (typeof Notification !== "undefined" && Notification.permission === "default") {
      void Notification.requestPermission().catch(() => undefined);
    }
    setNow(Date.now());
    commit(startFocusTimer(timerRef.current, Date.now()));
  };

  const openSettings = () => {
    setDraftWork(String(timerRef.current.workMin));
    setDraftBreak(String(timerRef.current.breakMin));
    setSettingsOpen(true);
  };

  const applySettings = () => {
    const workMin = Math.min(180, Math.max(1, Math.round(Number(draftWork) || timer.workMin)));
    const breakMin = Math.min(60, Math.max(1, Math.round(Number(draftBreak) || timer.breakMin)));
    const current = timerRef.current;
    const next: FocusTimerState = { ...current, workMin, breakMin };
    if (current.status === "idle") {
      next.remainingMs = focusModeDurationMs(current.mode, workMin, breakMin);
    }
    commit(next);
    setSettingsOpen(false);
  };

  return (
    <div ref={rootRef} className={cn(className, "relative flex h-full min-h-0 flex-col")}>
      <div className="flex items-center justify-between gap-1">
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
            timer.mode === "work"
              ? "bg-primary/15 text-primary"
              : "bg-emerald-500/15 text-emerald-400"
          )}
        >
          {timer.mode === "work" ? "Focus" : "Break"}
        </span>
        <button
          type="button"
          aria-label="Focus timer settings"
          title="Timer lengths"
          onClick={openSettings}
          className="rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <Settings className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2">
        <div
          className={cn(
            "relative h-[104px] w-[104px]",
            timer.mode === "break" && "text-emerald-400"
          )}
        >
          <svg viewBox="0 0 104 104" className="h-full w-full -rotate-90">
            <circle
              cx="52"
              cy="52"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="6"
              className="text-muted/70"
            />
            <circle
              cx="52"
              cy="52"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - progress)}
              className={timer.mode === "work" ? "text-primary" : "text-emerald-400"}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono text-xl font-semibold tabular-nums text-foreground">
              {formatFocusMs(remaining)}
            </span>
            <span className="text-[10px] capitalize text-muted-foreground">{timer.status}</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {timer.status === "running" ? (
            <button
              type="button"
              onClick={() => {
                setNow(Date.now());
                commit(pauseFocusTimer(timerRef.current, Date.now()));
              }}
              className="flex items-center gap-1 rounded-md border border-border bg-accent px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:bg-accent/80"
            >
              <Pause className="h-3.5 w-3.5" />
              Pause
            </button>
          ) : (
            <button
              type="button"
              onClick={start}
              className="flex items-center gap-1 rounded-md border border-ring bg-primary/15 px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:bg-primary/25"
            >
              <Play className="h-3.5 w-3.5" />
              {timer.status === "paused" ? "Resume" : "Start"}
            </button>
          )}
          {timer.status !== "idle" ? (
            <button
              type="button"
              aria-label="Reset timer"
              title="Reset"
              onClick={() => {
                setNow(Date.now());
                commit(resetFocusTimer(timerRef.current));
              }}
              className="rounded-md border border-border p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
      </div>

      {settingsOpen ? (
        <div className={cn("absolute inset-1 z-30 flex flex-col gap-2 p-2", menuSurfaceClass)}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-foreground">Timer lengths</span>
            <button
              type="button"
              aria-label="Close timer settings"
              onClick={() => setSettingsOpen(false)}
              className="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <label className="flex items-center justify-between gap-2 text-xs text-foreground">
            Focus minutes
            <input
              type="number"
              min={1}
              max={180}
              value={draftWork}
              onChange={(event) => setDraftWork(event.target.value)}
              aria-label="Focus minutes"
              className="w-16 rounded border border-border bg-card px-2 py-1 text-xs text-foreground outline-none focus:border-ring"
            />
          </label>
          <label className="flex items-center justify-between gap-2 text-xs text-foreground">
            Break minutes
            <input
              type="number"
              min={1}
              max={60}
              value={draftBreak}
              onChange={(event) => setDraftBreak(event.target.value)}
              aria-label="Break minutes"
              className="w-16 rounded border border-border bg-card px-2 py-1 text-xs text-foreground outline-none focus:border-ring"
            />
          </label>
          <button
            type="button"
            onClick={applySettings}
            className="mt-auto self-end rounded border border-ring bg-accent px-2 py-1 text-[11px] font-medium text-foreground transition-colors hover:bg-accent/80"
          >
            Apply
          </button>
        </div>
      ) : null}
    </div>
  );
};

export default FocusTimerWidget;
