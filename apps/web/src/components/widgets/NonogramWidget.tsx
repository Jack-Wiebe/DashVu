"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { BarChart3, RotateCcw } from "lucide-react";
import {
  dailyNonogram,
  emptyGrid,
  isNonogramSolved,
  localDateKey,
  NONOGRAM_SIZES,
  nonogramDailyStats,
  nonogramWinTier,
  practiceNonogram,
  type NonogramGrid,
  type NonogramPuzzle,
  type NonogramSize,
  type WinBanner,
} from "@dashvu/core";

import { usePreferences } from "@/components/PreferencesProvider";
import { trpc } from "@/lib/trpc/client";
import { cn } from "@/lib/utils";
import type { WidgetComponentProps } from "@/types/widget";
import GameCelebration from "./GameCelebration";

const NonogramWidget: React.FC<WidgetComponentProps> = ({
  className,
  groupId,
  settings,
  onSettingsChange,
}) => {
  const { reduceMotion } = usePreferences();
  const todayKey = localDateKey();
  const groupScope = groupId ?? "";
  const storedSize = settings?.size;
  const size: NonogramSize =
    typeof storedSize === "number" && (NONOGRAM_SIZES as readonly number[]).includes(storedSize)
      ? (storedSize as NonogramSize)
      : 6;
  const setSize = (value: NonogramSize) => onSettingsChange?.({ ...(settings ?? {}), size: value });
  const [practice, setPractice] = useState<{ seed: string } | null>(null);
  const [grid, setGrid] = useState<NonogramGrid>(() => emptyGrid(6));
  const [active, setActive] = useState({ x: 0, y: 0 });
  const [focused, setFocused] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [celebration, setCelebration] = useState<{
    banner: WinBanner;
    streak: number;
  } | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const saveAttemptedRef = useRef<string | null>(null);
  const celebratedRef = useRef(false);

  const puzzle = useMemo<NonogramPuzzle>(
    () => (practice ? practiceNonogram(size, practice.seed) : dailyNonogram(todayKey, size)),
    [practice, size, todayKey]
  );
  const n = puzzle.size;
  const cellPct = (100 / (n + 4.6)).toFixed(3);

  const utils = trpc.useUtils();
  const dailyKey = `${todayKey}:${size}`;
  const record = trpc.game.get.useQuery(
    { groupId: groupScope, game: "nonogram", key: dailyKey },
    { enabled: Boolean(groupId) }
  );
  const list = trpc.game.list.useQuery(
    { groupId: groupScope, game: "nonogram", limit: 400 },
    { enabled: Boolean(groupId) }
  );
  const save = trpc.game.save.useMutation({
    onSuccess: () => {
      void utils.game.get.invalidate();
      void utils.game.list.invalidate();
    },
    onError: () => {
      saveAttemptedRef.current = null;
    },
  });

  const solved = isNonogramSolved(grid, puzzle.solution);
  const completed = record.data?.data.completed === true;

  useEffect(() => {
    setGrid(emptyGrid(puzzle.size));
    setActive({ x: 0, y: 0 });
  }, [puzzle]);

  useEffect(() => {
    if (!solved || practice || completed) return;
    if (saveAttemptedRef.current === dailyKey) return;
    saveAttemptedRef.current = dailyKey;
    save.mutate({
      groupId: groupScope,
      game: "nonogram",
      key: dailyKey,
      data: { completed: true },
    });
  }, [solved, practice, completed, dailyKey, groupScope, save]);

  const stats = useMemo(
    () =>
      nonogramDailyStats(
        (list.data ?? []).map((row) => row.key),
        todayKey
      ),
    [list.data, todayKey]
  );

  useEffect(() => {
    if (!solved) {
      celebratedRef.current = false;
      return;
    }
    if (celebratedRef.current) return;
    celebratedRef.current = true;
    if (practice) return;

    const doneKeys = new Set((list.data ?? []).map((row) => row.key));
    doneKeys.add(dailyKey);
    const allThreeToday = NONOGRAM_SIZES.every((value) => doneKeys.has(`${todayKey}:${value}`));
    const streak = nonogramDailyStats([...doneKeys], todayKey)[size].current;
    setCelebration({ banner: nonogramWinTier(size, allThreeToday), streak });
  }, [solved, practice, list.data, dailyKey, todayKey, size]);

  const toggle = (y: number, x: number) => {
    setGrid((current) =>
      current.map((row, rowIndex) =>
        rowIndex === y ? row.map((cell, cellIndex) => (cellIndex === x ? !cell : cell)) : row
      )
    );
  };

  const handleCellClick = (y: number, x: number) => {
    setActive({ x, y });
    toggle(y, x);
    gridRef.current?.focus();
  };

  const handleGridKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const { key } = event;

    if (key === "ArrowUp" || key === "ArrowDown" || key === "ArrowLeft" || key === "ArrowRight") {
      event.preventDefault();
      setActive((current) => ({
        x: Math.min(
          n - 1,
          Math.max(0, current.x + (key === "ArrowRight" ? 1 : key === "ArrowLeft" ? -1 : 0))
        ),
        y: Math.min(
          n - 1,
          Math.max(0, current.y + (key === "ArrowDown" ? 1 : key === "ArrowUp" ? -1 : 0))
        ),
      }));
      return;
    }

    if (key === "Enter" || key === " ") {
      event.preventDefault();
      toggle(active.y, active.x);
    }
  };

  const resetBoard = () => {
    setGrid(emptyGrid(puzzle.size));
    gridRef.current?.focus();
  };

  const enterPractice = () => {
    setPractice((current) => (current ? current : { seed: `${Date.now()}-${Math.random()}` }));
  };

  const newPracticePuzzle = () => {
    setPractice({ seed: `${Date.now()}-${Math.random()}` });
    gridRef.current?.focus();
  };

  return (
    <div className={cn(className, "relative flex h-full min-h-0 flex-col gap-1")}>
      <div className="flex shrink-0 flex-wrap items-center gap-1">
        <button
          type="button"
          onClick={() => setShowStats((value) => !value)}
          aria-label="Toggle statistics"
          aria-pressed={showStats}
          className={cn(
            "rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
            showStats && "bg-accent text-foreground"
          )}
        >
          <BarChart3 className="h-3.5 w-3.5" />
        </button>

        <div className="flex rounded-md bg-muted/60 p-0.5" role="group" aria-label="Puzzle size">
          {NONOGRAM_SIZES.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={size === value}
              aria-label={`${value} by ${value} puzzle`}
              title={`${value}×${value}`}
              onClick={() => setSize(value)}
              className={cn(
                "rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors",
                size === value
                  ? "bg-accent text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {value}
            </button>
          ))}
        </div>

        <div className="flex rounded-md bg-muted/60 p-0.5" role="group" aria-label="Game mode">
          <button
            type="button"
            aria-pressed={!practice}
            onClick={() => setPractice(null)}
            className={cn(
              "rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors",
              !practice
                ? "bg-accent text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Daily
          </button>
          <button
            type="button"
            aria-pressed={Boolean(practice)}
            onClick={enterPractice}
            className={cn(
              "rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors",
              practice ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground"
            )}
          >
            Practice
          </button>
        </div>

        {practice ? (
          <button
            type="button"
            onClick={newPracticePuzzle}
            className="rounded border border-border px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            New
          </button>
        ) : null}

        <button
          type="button"
          onClick={resetBoard}
          aria-label="Reset board"
          title="Reset board"
          className="rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>

        <span className="ml-auto flex items-center gap-1.5 text-[10px] text-muted-foreground">
          <span>{todayKey}</span>
          {solved || (!practice && completed) ? (
            <span className="text-emerald-500">Solved</span>
          ) : null}
        </span>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center [container-type:size]">
        {showStats ? (
          <div className="flex w-full flex-col justify-center gap-1 px-1 text-[11px]">
            <div className="grid grid-cols-[2.8rem_1fr_1fr_1fr] items-center gap-1 text-[10px] uppercase tracking-wide text-muted-foreground">
              <span>Size</span>
              <span>Solved</span>
              <span>Streak</span>
              <span>Best</span>
            </div>
            {NONOGRAM_SIZES.map((value) => (
              <div key={value} className="grid grid-cols-[2.8rem_1fr_1fr_1fr] items-center gap-1">
                <span className="font-medium">
                  {value}×{value}
                </span>
                <span>{stats[value].solved}</span>
                <span>{stats[value].current}</span>
                <span>{stats[value].best}</span>
              </div>
            ))}
          </div>
        ) : (
          <div
            ref={gridRef}
            tabIndex={0}
            role="application"
            aria-label={`Nonogram ${n} by ${n}`}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onKeyDown={handleGridKeyDown}
            className="relative outline-none"
            style={
              {
                "--cell": `min(${cellPct}cqw, ${cellPct}cqh)`,
              } as CSSProperties
            }
          >
            <div
              className="absolute bottom-full left-0 grid w-full items-end gap-0.5 pb-0.5"
              style={{ gridTemplateColumns: `repeat(${n}, var(--cell))` }}
            >
              {puzzle.clues.cols.map((runs, column) => (
                <span
                  key={column}
                  className="flex flex-col items-center justify-end text-muted-foreground"
                  style={{ fontSize: "calc(var(--cell) * 0.42)", lineHeight: 1.05 }}
                >
                  {runs.length > 0 ? (
                    runs.map((run, runIndex) => <span key={runIndex}>{run}</span>)
                  ) : (
                    <span>0</span>
                  )}
                </span>
              ))}
            </div>

            <div
              className="absolute right-full top-0 grid h-full gap-0.5 pr-0.5"
              style={{ gridTemplateRows: `repeat(${n}, var(--cell))` }}
            >
              {puzzle.clues.rows.map((runs, row) => (
                <span
                  key={row}
                  className="flex items-center justify-end gap-[0.2em] whitespace-nowrap text-muted-foreground"
                  style={{ fontSize: "calc(var(--cell) * 0.42)", lineHeight: 1.05 }}
                >
                  {runs.length > 0 ? (
                    runs.map((run, runIndex) => <span key={runIndex}>{run}</span>)
                  ) : (
                    <span>0</span>
                  )}
                </span>
              ))}
            </div>

            <div
              className="grid gap-0.5"
              style={{
                gridTemplateColumns: `repeat(${n}, var(--cell))`,
                gridTemplateRows: `repeat(${n}, var(--cell))`,
              }}
            >
              {grid.map((row, y) =>
                row.map((cell, x) => (
                  <button
                    key={`${y}-${x}`}
                    type="button"
                    tabIndex={-1}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => handleCellClick(y, x)}
                    aria-label={`Cell row ${y + 1} column ${x + 1}`}
                    aria-pressed={cell}
                    style={celebration ? ({ "--i": y * n + x } as CSSProperties) : undefined}
                    className={cn(
                      "h-[var(--cell)] w-[var(--cell)] cursor-pointer rounded-sm border transition-colors",
                      cell
                        ? "border-foreground bg-foreground"
                        : "border-border bg-background hover:bg-accent",
                      focused &&
                        active.y === y &&
                        active.x === x &&
                        "ring-2 ring-foreground ring-offset-1 ring-offset-background",
                      celebration && "dv-ripple-pop"
                    )}
                  />
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {celebration ? (
        <GameCelebration
          banner={celebration.banner}
          streak={celebration.streak}
          seed={dailyKey}
          reducedMotion={reduceMotion}
          onDone={() => setCelebration(null)}
        />
      ) : null}
    </div>
  );
};

export default NonogramWidget;
