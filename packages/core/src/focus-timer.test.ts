import { describe, expect, it } from "vitest";

import {
  completeFocusSegment,
  formatFocusMs,
  parseFocusTimerSettings,
  pauseFocusTimer,
  resetFocusTimer,
  startFocusTimer,
  tickFocusTimer,
} from "./focus-timer";

describe("focus timer helpers", () => {
  it("parses settings with defaults and clamps", () => {
    const state = parseFocusTimerSettings({}, 0);
    expect(state).toMatchObject({
      workMin: 25,
      breakMin: 5,
      status: "idle",
      mode: "work",
      remainingMs: 25 * 60_000,
    });
    expect(parseFocusTimerSettings({ workMin: 999, breakMin: 0 }, 0).workMin).toBe(180);
    expect(parseFocusTimerSettings({ workMin: 999, breakMin: 0 }, 0).breakMin).toBe(1);
  });

  it("formats mm:ss", () => {
    expect(formatFocusMs(0)).toBe("00:00");
    expect(formatFocusMs(65_000)).toBe("01:05");
    expect(formatFocusMs(999)).toBe("00:01");
  });

  it("starts, pauses and resumes from persisted state", () => {
    const base = resetFocusTimer({ workMin: 1, breakMin: 1, mode: "work" });
    expect(base.remainingMs).toBe(60_000);

    const started = startFocusTimer(base, 1000);
    expect(started.status).toBe("running");
    expect(started.endsAt).toBe(61_000);

    const tick = tickFocusTimer(started, 11_000);
    expect(tick.completed).toBe(false);
    expect(tick.state.remainingMs).toBe(50_000);

    const paused = pauseFocusTimer(tick.state, 11_000);
    expect(paused.status).toBe("paused");
    expect(paused.endsAt).toBeNull();
    expect(paused.remainingMs).toBe(50_000);

    const resumed = startFocusTimer(paused, 20_000);
    expect(resumed.endsAt).toBe(70_000);
  });

  it("stops at the next mode and waits for Start on completion", () => {
    const started = startFocusTimer(resetFocusTimer({ workMin: 1, breakMin: 2, mode: "work" }), 0);
    const done = tickFocusTimer(started, 60_000);
    expect(done.completed).toBe(true);
    expect(done.state).toMatchObject({
      status: "idle",
      mode: "break",
      endsAt: null,
      remainingMs: 120_000,
    });
    const breakDone = completeFocusSegment(done.state);
    expect(breakDone).toMatchObject({ status: "idle", mode: "work", remainingMs: 60_000 });
  });
});
