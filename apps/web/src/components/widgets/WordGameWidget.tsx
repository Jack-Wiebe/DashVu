"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { BarChart3, Share2 } from "lucide-react";
import {
  computeStreak,
  dailyWord,
  evaluateGuess,
  hardModeViolation,
  isKnownWord,
  isWordLengthValid,
  localDateKey,
  seededRandom,
  shareGrid,
  WORD_ANSWERS,
  wordWinTier,
  type GuessRow,
  type LetterState,
  type WinBanner,
} from "@dashvu/core";

import { usePreferences } from "@/components/PreferencesProvider";
import { useToast } from "@/hooks/use-toast";
import { trpc } from "@/lib/trpc/client";
import { cn } from "@/lib/utils";
import type { WidgetComponentProps } from "@/types/widget";
import GameCelebration from "./GameCelebration";

const MAX_GUESSES = 6;
const KEY_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];

const STATE_CLASSES: Record<LetterState, string> = {
  correct: "border-emerald-500 bg-emerald-500/80 text-white",
  present: "border-amber-500 bg-amber-500/80 text-white",
  absent: "border-border bg-muted/70 text-muted-foreground",
};

interface PracticeState {
  answer: string;
  rows: GuessRow[];
}

const WordGameWidget: React.FC<WidgetComponentProps> = ({
  className,
  groupId,
  settings,
  onSettingsChange,
}) => {
  const { toast } = useToast();
  const { reduceMotion } = usePreferences();
  const utils = trpc.useUtils();
  const groupScope = groupId ?? "";
  const [todayKey, setTodayKey] = useState(() => localDateKey());
  const [draft, setDraft] = useState("");
  const [practice, setPractice] = useState<PracticeState | null>(null);
  const [showStats, setShowStats] = useState(false);
  const [celebration, setCelebration] = useState<{
    banner: WinBanner;
    streak: number;
  } | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);

  const hardMode = settings?.hardMode === true;

  const daily = trpc.game.get.useQuery(
    { groupId: groupScope, game: "wordGame", key: todayKey },
    { enabled: Boolean(groupId) }
  );
  const history = trpc.game.list.useQuery(
    { groupId: groupScope, game: "wordGame", limit: 400 },
    { enabled: Boolean(groupId) }
  );

  const save = trpc.game.save.useMutation({
    onSuccess: () => {
      void utils.game.get.invalidate();
      void utils.game.list.invalidate();
    },
  });

  useEffect(() => {
    frameRef.current?.focus();
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      const next = localDateKey();
      setTodayKey((current) => (current === next ? current : next));
    }, 60_000);
    return () => clearInterval(interval);
  }, []);

  const answer = practice?.answer ?? dailyWord(todayKey);

  const savedRows = useMemo<GuessRow[]>(() => {
    const guesses = (daily.data?.data.guesses as string[] | undefined) ?? [];
    return guesses.map((guess) => ({ guess, states: evaluateGuess(guess, answer) }));
  }, [daily.data, answer]);

  const rows = practice?.rows ?? savedRows;
  const solved = rows.some(
    (row) => row.guess === answer && row.states.every((s) => s === "correct")
  );
  const complete = solved || rows.length >= MAX_GUESSES;

  const submit = useCallback(() => {
    if (draft.length !== 5) return;
    if (!isWordLengthValid(draft) || !isKnownWord(draft)) {
      toast({
        variant: "destructive",
        title: "Not in the word list",
        description: draft.toUpperCase(),
      });
      return;
    }
    if (hardMode && !practice) {
      const violation = hardModeViolation(rows, draft);
      if (violation) {
        toast({ variant: "destructive", title: violation });
        return;
      }
    }

    const states = evaluateGuess(draft, answer);
    setDraft("");

    if (practice) {
      setPractice({ answer: practice.answer, rows: [...practice.rows, { guess: draft, states }] });
      return;
    }

    const guesses = [...rows.map((row) => row.guess), draft];
    save.mutate({
      groupId: groupScope,
      game: "wordGame",
      key: todayKey,
      data: {
        guesses,
        solved: draft === answer,
        guessCount: guesses.length,
      },
    });

    if (draft === answer) {
      const solvedKeys = [
        ...(history.data ?? []).filter((row) => row.data.solved === true).map((row) => row.key),
        todayKey,
      ];
      const streak = computeStreak(solvedKeys, todayKey).current;
      setCelebration({ banner: wordWinTier(guesses.length), streak });
    }
  }, [answer, draft, groupScope, hardMode, history.data, practice, rows, save, toast, todayKey]);

  const handleKey = useCallback(
    (key: string) => {
      if (complete) return;
      if (key === "Enter") {
        submit();
        return;
      }
      if (key === "Backspace") {
        setDraft((value) => value.slice(0, -1));
        return;
      }
      if (/^[a-zA-Z]$/.test(key)) {
        setDraft((value) => (value.length >= 5 ? value : `${value}${key.toLowerCase()}`));
      }
    },
    [complete, submit]
  );

  const startPractice = () => {
    const pool = WORD_ANSWERS;
    const random = seededRandom(`practice:${Date.now()}`);
    setPractice({ answer: pool[Math.floor(random() * pool.length)], rows: [] });
    setDraft("");
    frameRef.current?.focus();
  };

  const share = async () => {
    if (!complete) return;
    const score = solved ? rows.length : "X";
    const text = `DashVu Word ${todayKey} ${score}/${MAX_GUESSES}\n\n${shareGrid(rows)}`;
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: "Result copied" });
    } catch {
      toast({ variant: "destructive", title: "Could not copy result" });
    }
  };

  const stats = useMemo(() => {
    const records = history.data ?? [];
    const solvedKeys = records.filter((row) => row.data.solved === true).map((row) => row.key);
    const streak = computeStreak(solvedKeys, todayKey);
    const distribution = new Map<number, number>();
    for (const row of records) {
      if (row.data.solved !== true) continue;
      const count = Number(row.data.guessCount ?? 0);
      if (count >= 1 && count <= MAX_GUESSES) {
        distribution.set(count, (distribution.get(count) ?? 0) + 1);
      }
    }
    const played = records.length;
    const wins = solvedKeys.length;

    return {
      played,
      wins,
      winRate: played > 0 ? Math.round((wins / played) * 100) : 0,
      current: streak.current,
      best: streak.best,
      distribution,
    };
  }, [history.data, todayKey]);

  const boardCells = Array.from({ length: MAX_GUESSES * 5 }, (_, cellIndex) => {
    const rowIndex = Math.floor(cellIndex / 5);
    const letterIndex = cellIndex % 5;
    const row = rows[rowIndex];
    if (row) {
      return {
        letter: row.guess[letterIndex],
        state: row.states[letterIndex] as LetterState | null,
      };
    }
    const isDraft = rowIndex === rows.length && !complete;
    return { letter: isDraft ? (draft[letterIndex] ?? "") : "", state: null };
  });

  return (
    <div className={cn(className, "relative flex h-full min-h-0 flex-col gap-2")}>
      <div className="flex flex-wrap items-center gap-1">
        <button
          type="button"
          onClick={() => setShowStats((value) => !value)}
          className={cn(
            "rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
            showStats && "bg-accent text-foreground"
          )}
          aria-label="Toggle statistics"
          aria-pressed={showStats}
        >
          <BarChart3 className="h-3.5 w-3.5" />
        </button>

        <div
          className="flex rounded-md bg-muted/60 p-0.5"
          role="group"
          aria-label="Difficulty mode"
        >
          {[false, true].map((value) => (
            <button
              key={String(value)}
              type="button"
              aria-pressed={hardMode === value}
              onClick={() => onSettingsChange?.({ ...(settings ?? {}), hardMode: value })}
              className={cn(
                "rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors",
                hardMode === value
                  ? "bg-accent text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {value ? "Hard" : "Normal"}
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
            onClick={() => {
              if (!practice) startPractice();
            }}
            className={cn(
              "rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors",
              practice ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground"
            )}
          >
            Practice
          </button>
        </div>

        {complete ? (
          <button
            type="button"
            onClick={share}
            className="ml-auto flex items-center gap-1 rounded border border-border px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <Share2 className="h-3 w-3" />
            Share
          </button>
        ) : (
          <span className="ml-auto text-[10px] text-muted-foreground">{todayKey}</span>
        )}
      </div>

      {showStats ? (
        <div className="min-h-0 flex-1 overflow-y-auto rounded-md border border-border p-2 text-xs">
          <div className="grid grid-cols-4 gap-1 text-center">
            {[
              { label: "Played", value: stats.played },
              { label: "Win %", value: stats.winRate },
              { label: "Streak", value: stats.current },
              { label: "Best", value: stats.best },
            ].map((item) => (
              <div key={item.label}>
                <p className="text-sm font-semibold">{item.value}</p>
                <p className="text-[10px] text-muted-foreground">{item.label}</p>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
            Guess distribution
          </p>
          <div className="mt-1 flex flex-col gap-0.5">
            {Array.from({ length: MAX_GUESSES }, (_, index) => index + 1).map((count) => {
              const value = stats.distribution.get(count) ?? 0;
              const max = Math.max(1, ...stats.distribution.values());
              return (
                <div key={count} className="flex items-center gap-1">
                  <span className="w-2 text-[10px] text-muted-foreground">{count}</span>
                  <div
                    className="h-3 rounded-sm bg-emerald-500/70"
                    style={{ width: `${Math.max(6, (value / max) * 100)}%` }}
                  />
                  <span className="text-[10px] text-muted-foreground">{value}</span>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div
          ref={frameRef}
          tabIndex={0}
          role="application"
          aria-label="Word game board"
          onKeyDown={(event) => {
            if (
              event.key === "Enter" ||
              event.key === "Backspace" ||
              /^[a-zA-Z]$/.test(event.key)
            ) {
              event.preventDefault();
              handleKey(event.key);
            }
          }}
          onClick={() => frameRef.current?.focus()}
          className="flex min-h-0 flex-1 flex-col items-center gap-[min(1.4cqw,1.2cqh)] outline-none [container-type:size]"
        >
          <div className="flex min-h-0 w-full flex-1 items-center justify-center">
            <div className="grid aspect-[5/6] w-[min(100cqw,calc((100cqh-30cqh)*5/6))] grid-cols-5 grid-rows-6 gap-[min(1.4cqw,1.2cqh)]">
              {boardCells.map((cell, cellIndex) => (
                <span
                  key={cellIndex}
                  style={celebration ? ({ "--i": cellIndex } as CSSProperties) : undefined}
                  className={cn(
                    "flex items-center justify-center rounded border text-[length:min(11cqw,6.8cqh)] font-semibold uppercase leading-none",
                    cell.state ? STATE_CLASSES[cell.state] : "border-border text-foreground",
                    celebration && "dv-ripple-pop"
                  )}
                >
                  {cell.letter}
                </span>
              ))}
            </div>
          </div>

          {complete ? (
            <p className="text-[length:min(3.6cqw,2.6cqh)] font-medium text-muted-foreground">
              {solved ? `Solved in ${rows.length}!` : `The word was ${answer.toUpperCase()}`}
            </p>
          ) : null}

          <div className="mx-auto flex w-full max-w-[28rem] flex-col gap-[min(1cqw,0.8cqh)]">
            {KEY_ROWS.map((keys) => (
              <div key={keys} className="flex w-full gap-[min(1cqw,0.8cqh)]">
                {keys.split("").map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleKey(key)}
                    className="flex min-w-0 flex-1 items-center justify-center rounded border border-border text-[length:min(5.2cqw,4cqh)] font-medium uppercase text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                    style={{ height: "min(7cqh, 11cqw)" }}
                  >
                    {key}
                  </button>
                ))}
                {keys === KEY_ROWS[KEY_ROWS.length - 1] ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleKey("Backspace")}
                      className="flex min-w-0 flex-1 items-center justify-center rounded border border-border text-[length:min(5.2cqw,4cqh)] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                      style={{ height: "min(7cqh, 11cqw)" }}
                      aria-label="Delete letter"
                    >
                      ⌫
                    </button>
                    <button
                      type="button"
                      onClick={() => handleKey("Enter")}
                      className="flex min-w-0 flex-1 items-center justify-center rounded border border-border text-[length:min(5.2cqw,4cqh)] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                      style={{ height: "min(7cqh, 11cqw)" }}
                      aria-label="Submit guess"
                    >
                      ⏎
                    </button>
                  </>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      )}

      {celebration ? (
        <GameCelebration
          banner={celebration.banner}
          streak={celebration.streak}
          seed={`${todayKey}:${rows.length}`}
          reducedMotion={reduceMotion}
          onDone={() => setCelebration(null)}
        />
      ) : null}
    </div>
  );
};

export default WordGameWidget;
