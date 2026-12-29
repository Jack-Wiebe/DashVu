export type FocusTimerStatus = "idle" | "running" | "paused";
export type FocusTimerMode = "work" | "break";

export interface FocusTimerState {
  workMin: number;
  breakMin: number;
  status: FocusTimerStatus;
  mode: FocusTimerMode;
  endsAt: number | null;
  remainingMs: number;
}

export const DEFAULT_WORK_MIN = 25;
export const DEFAULT_BREAK_MIN = 5;

export function focusModeDurationMs(
  mode: FocusTimerMode,
  workMin: number,
  breakMin: number
): number {
  const minutes = Math.max(1, Math.floor(mode === "work" ? workMin : breakMin));
  return minutes * 60_000;
}

export function parseFocusTimerSettings(
  settings: Record<string, unknown> | null | undefined,
  now: number = Date.now()
): FocusTimerState {
  const readInt = (value: unknown, fallback: number, min: number, max: number) =>
    typeof value === "number" && Number.isFinite(value)
      ? Math.min(max, Math.max(min, Math.round(value)))
      : fallback;
  const workMin = readInt(settings?.workMin, DEFAULT_WORK_MIN, 1, 180);
  const breakMin = readInt(settings?.breakMin, DEFAULT_BREAK_MIN, 1, 60);
  const mode: FocusTimerMode = settings?.mode === "break" ? "break" : "work";
  const status: FocusTimerStatus =
    settings?.status === "running" || settings?.status === "paused" ? settings.status : "idle";
  const endsAt =
    status === "running" && typeof settings?.endsAt === "number" && Number.isFinite(settings.endsAt)
      ? settings.endsAt
      : null;
  const full = focusModeDurationMs(mode, workMin, breakMin);
  const remainingMs =
    status === "running"
      ? Math.max(0, (endsAt ?? now) - now)
      : typeof settings?.remainingMs === "number" && Number.isFinite(settings.remainingMs)
        ? Math.max(0, Math.min(full, settings.remainingMs))
        : full;
  return { workMin, breakMin, status, mode, endsAt, remainingMs };
}

export function formatFocusMs(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function startFocusTimer(state: FocusTimerState, now: number): FocusTimerState {
  const remaining =
    state.remainingMs > 0
      ? state.remainingMs
      : focusModeDurationMs(state.mode, state.workMin, state.breakMin);
  return { ...state, status: "running", endsAt: now + remaining, remainingMs: remaining };
}

export function pauseFocusTimer(state: FocusTimerState, now: number): FocusTimerState {
  if (state.status !== "running") return state;
  const remainingMs = Math.max(0, (state.endsAt ?? now) - now);
  return { ...state, status: "paused", endsAt: null, remainingMs };
}

export function resetFocusTimer(
  state: Pick<FocusTimerState, "workMin" | "breakMin" | "mode">,
  mode: FocusTimerMode = state.mode
): FocusTimerState {
  return {
    workMin: state.workMin,
    breakMin: state.breakMin,
    status: "idle",
    mode,
    endsAt: null,
    remainingMs: focusModeDurationMs(mode, state.workMin, state.breakMin),
  };
}

/** Work complete → break idle waiting for Start; break complete → work idle. */
export function completeFocusSegment(state: FocusTimerState): FocusTimerState {
  const nextMode: FocusTimerMode = state.mode === "work" ? "break" : "work";
  return resetFocusTimer(state, nextMode);
}

export function tickFocusTimer(
  state: FocusTimerState,
  now: number
): {
  state: FocusTimerState;
  completed: boolean;
} {
  if (state.status !== "running" || state.endsAt === null) {
    return { state, completed: false };
  }
  if (now >= state.endsAt) {
    return { state: completeFocusSegment(state), completed: true };
  }
  return { state: { ...state, remainingMs: state.endsAt - now }, completed: false };
}
