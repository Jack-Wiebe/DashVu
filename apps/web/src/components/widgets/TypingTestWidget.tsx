"use client";

import { useEffect, useRef, useState } from "react";
import {
  computeTypingResult,
  isPersonalBest,
  localDateKey,
  typingBestBanner,
  typingText,
  TYPING_DURATIONS,
  type TypingDuration,
  type WinBanner,
} from "@dashvu/core";

import { usePreferences } from "@/components/PreferencesProvider";
import { trpc } from "@/lib/trpc/client";
import { cn } from "@/lib/utils";
import type { WidgetComponentProps } from "@/types/widget";
import GameCelebration from "./GameCelebration";

type Status = "idle" | "running" | "done";

const TypingTestWidget: React.FC<WidgetComponentProps> = ({ className, groupId }) => {
  const { reduceMotion } = usePreferences();
  const utils = trpc.useUtils();
  const groupScope = groupId ?? "";
  const [duration, setDuration] = useState<TypingDuration>(30);
  const [status, setStatus] = useState<Status>("idle");
  const [text, setText] = useState(() => typingText(80));
  const [typed, setTyped] = useState("");
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [result, setResult] = useState<{ wpm: number; accuracy: number } | null>(null);
  const [celebration, setCelebration] = useState<{ banner: WinBanner; seed: string } | null>(null);

  const typedRef = useRef("");
  const correctRef = useRef(0);
  const finishedRef = useRef(false);
  const finishRef = useRef<(ms: number) => void>(() => undefined);

  const records = trpc.game.list.useQuery(
    { groupId: groupScope, game: "typingTest", limit: 20 },
    { enabled: Boolean(groupId) }
  );
  const save = trpc.game.save.useMutation({
    onSuccess: () => void utils.game.list.invalidate(),
  });

  finishRef.current = (ms: number) => {
    if (finishedRef.current) return;
    finishedRef.current = true;

    const outcome = computeTypingResult({
      durationMs: duration * 1000,
      typedChars: typedRef.current.length,
      correctChars: correctRef.current,
    });
    setResult(outcome);
    setStatus("done");
    setElapsedMs(ms);

    const previous = records.data?.find((row) => row.key === String(duration));
    const previousResult = previous
      ? {
          wpm: Number(previous.data.wpm ?? 0),
          accuracy: Number(previous.data.accuracy ?? 0),
        }
      : null;

    if (isPersonalBest(previousResult, outcome)) {
      save.mutate({
        groupId: groupScope,
        game: "typingTest",
        key: String(duration),
        data: { ...outcome, date: localDateKey() },
      });
      setCelebration({
        banner: typingBestBanner(outcome.wpm),
        seed: `typing:${duration}:${outcome.wpm}`,
      });
    }
  };

  useEffect(() => {
    if (status !== "running" || startedAt === null) return;
    const interval = setInterval(() => {
      const ms = Date.now() - startedAt;
      setElapsedMs(ms);
      if (ms >= duration * 1000) {
        clearInterval(interval);
        finishRef.current(ms);
      }
    }, 100);
    return () => clearInterval(interval);
  }, [status, startedAt, duration]);

  const start = () => {
    setText(typingText(80));
    setTyped("");
    typedRef.current = "";
    correctRef.current = 0;
    finishedRef.current = false;
    setResult(null);
    setElapsedMs(0);
    setStartedAt(Date.now());
    setStatus("running");
  };

  const handleTyped = (value: string) => {
    const next = value.slice(0, text.length);
    setTyped(next);
    typedRef.current = next;

    let count = 0;
    for (let i = 0; i < next.length; i += 1) {
      if (next[i] === text[i]) count += 1;
    }
    correctRef.current = count;
  };

  const remaining = Math.max(0, Math.ceil(duration - elapsedMs / 1000));

  const best = (value: TypingDuration) => {
    const row = records.data?.find((entry) => entry.key === String(value));
    return row ? `${Number(row.data.wpm ?? 0)} wpm` : "—";
  };

  return (
    <div className={cn(className, "relative flex h-full min-h-0 flex-col gap-2")}>
      <div className="flex items-center gap-1">
        <div className="flex rounded-md bg-muted/60 p-0.5">
          {TYPING_DURATIONS.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => {
                setDuration(value);
                setStatus("idle");
                setResult(null);
                setTyped("");
                typedRef.current = "";
                correctRef.current = 0;
              }}
              className={cn(
                "rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors",
                duration === value
                  ? "bg-accent text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {value}s
            </button>
          ))}
        </div>
        <span className="ml-auto text-[10px] text-muted-foreground">
          {status === "running" ? `${remaining}s` : `best ${best(duration)}`}
        </span>
      </div>

      <div className="min-h-0 flex-1 overflow-hidden rounded-md border border-border p-2 text-xs leading-relaxed">
        {status === "idle" ? (
          <span className="text-muted-foreground">{text}</span>
        ) : (
          <span className="font-mono">
            {text.split("").map((char, index) => {
              const typedChar = typed[index];
              const className =
                typedChar === undefined
                  ? "text-muted-foreground"
                  : typedChar === char
                    ? "text-emerald-500"
                    : "rounded-sm bg-destructive/20 text-destructive";
              return (
                <span key={index} className={className}>
                  {char}
                </span>
              );
            })}
          </span>
        )}
      </div>

      {status === "done" && result ? (
        <div className="flex items-center justify-center gap-3 text-xs">
          <span className="font-semibold">{result.wpm} wpm</span>
          <span className="text-muted-foreground">{result.accuracy}% accuracy</span>
          <button
            type="button"
            onClick={start}
            className="rounded border border-border px-2 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            Again
          </button>
        </div>
      ) : status === "running" ? (
        <textarea
          autoFocus
          value={typed}
          onChange={(event) => handleTyped(event.target.value)}
          aria-label="Typing input"
          spellCheck={false}
          className="h-9 w-full resize-none rounded border border-border bg-background p-1 font-mono text-xs text-foreground outline-none"
          placeholder="Type the text above…"
        />
      ) : (
        <button
          type="button"
          onClick={start}
          className="rounded border border-border px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          Start typing test
        </button>
      )}

      {celebration ? (
        <GameCelebration
          banner={celebration.banner}
          seed={celebration.seed}
          reducedMotion={reduceMotion}
          onDone={() => setCelebration(null)}
        />
      ) : null}
    </div>
  );
};

export default TypingTestWidget;
