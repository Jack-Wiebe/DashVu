"use client";

import { useMemo, useState } from "react";
import {
  computeStreak,
  localDateKey,
  scoreTrivia,
  seededShuffle,
  TRIVIA_CATEGORIES,
  triviaWinTier,
  type WinBanner,
} from "@dashvu/core";

import { usePreferences } from "@/components/PreferencesProvider";
import { trpc } from "@/lib/trpc/client";
import { cn } from "@/lib/utils";
import type { WidgetComponentProps } from "@/types/widget";
import GameCelebration from "./GameCelebration";

type Mode = "daily" | "custom";

const TriviaWidget: React.FC<WidgetComponentProps> = ({
  className,
  groupId,
  settings,
  onSettingsChange,
}) => {
  const { reduceMotion } = usePreferences();
  const todayKey = localDateKey();
  const groupScope = groupId ?? "";
  const category = typeof settings?.category === "number" ? settings.category : undefined;

  const [mode, setMode] = useState<Mode>("daily");
  const [freshSeed, setFreshSeed] = useState(0);
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [finished, setFinished] = useState(false);
  const [celebration, setCelebration] = useState<{
    banner: WinBanner;
    streak: number;
  } | null>(null);

  const utils = trpc.useUtils();
  const dailyRecord = trpc.game.get.useQuery(
    { groupId: groupScope, game: "trivia", key: todayKey },
    { enabled: Boolean(groupId) }
  );
  const history = trpc.game.list.useQuery(
    { groupId: groupScope, game: "trivia", limit: 400 },
    { enabled: Boolean(groupId) }
  );
  const questionSet = trpc.trivia.getSet.useQuery({
    category: mode === "daily" ? undefined : category,
    amount: 10,
    fresh: mode === "custom" && freshSeed > 0,
  });
  const save = trpc.game.save.useMutation({
    onSuccess: () => void utils.game.get.invalidate(),
  });

  const questions = useMemo(() => {
    const data = questionSet.data ?? [];
    return data.map((question, questionIndex) => ({
      ...question,
      options: seededShuffle(question.answers, `${todayKey}:${mode}:${freshSeed}:${questionIndex}`),
    }));
  }, [questionSet.data, todayKey, mode, freshSeed]);

  const dailyScore =
    typeof dailyRecord.data?.data.score === "number"
      ? (dailyRecord.data.data.score as number)
      : null;

  const reset = (nextMode: Mode) => {
    setMode(nextMode);
    setIndex(0);
    setChosen(null);
    setAnswers([]);
    setFinished(false);
    setFreshSeed((value) => value + 1);
  };

  const question = questions[index];

  const selectOption = (optionIndex: number) => {
    if (chosen !== null || !question) return;
    setChosen(optionIndex);
    setAnswers((value) => {
      const next = [...value];
      next[index] = optionIndex;
      return next;
    });
  };

  const next = () => {
    if (!question) return;
    const isLast = index >= questions.length - 1;
    if (!isLast) {
      setIndex((value) => value + 1);
      setChosen(null);
      return;
    }

    const correct = questions.map((item) => item.options.indexOf(item.correct));
    const score = scoreTrivia(answers, correct);
    setFinished(true);

    if (mode === "daily") {
      save.mutate({
        groupId: groupScope,
        game: "trivia",
        key: todayKey,
        data: { score, total: questions.length, correct },
      });

      const solvedKeys = [...(history.data ?? []).map((row) => row.key), todayKey];
      const streak = computeStreak(solvedKeys, todayKey).current;
      setCelebration({ banner: triviaWinTier(score, questions.length), streak });
    }
  };

  return (
    <div className={cn(className, "relative flex h-full min-h-0 flex-col gap-2")}>
      <div className="flex items-center gap-1">
        <div className="flex rounded-md bg-muted/60 p-0.5">
          {(
            [
              { id: "daily" as const, label: "Daily" },
              { id: "custom" as const, label: "Practice" },
            ] satisfies { id: Mode; label: string }[]
          ).map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => reset(entry.id)}
              className={cn(
                "rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors",
                mode === entry.id
                  ? "bg-accent text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {entry.label}
            </button>
          ))}
        </div>

        {mode === "custom" ? (
          <select
            value={category ?? ""}
            onChange={(event) =>
              onSettingsChange?.({
                ...(settings ?? {}),
                category: event.target.value ? Number(event.target.value) : undefined,
              })
            }
            aria-label="Trivia category"
            className="ml-auto max-w-[7rem] rounded border border-border bg-background px-1 py-0.5 text-[10px] text-foreground outline-none"
          >
            <option value="">Any</option>
            {TRIVIA_CATEGORIES.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.label}
              </option>
            ))}
          </select>
        ) : (
          <span className="ml-auto text-[10px] text-muted-foreground">
            {dailyScore !== null ? `Today ${dailyScore}/${questions.length || 10}` : "Daily 10"}
          </span>
        )}
      </div>

      {questionSet.isLoading ? (
        <div className="flex flex-1 items-center justify-center text-xs text-muted-foreground">
          Loading questions…
        </div>
      ) : questionSet.isError ? (
        <div className="flex flex-1 items-center justify-center text-center text-xs text-muted-foreground">
          Trivia is unavailable right now.
        </div>
      ) : questions.length === 0 ? (
        <div className="flex flex-1 items-center justify-center text-xs text-muted-foreground">
          No questions.
        </div>
      ) : finished ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
          <p className="text-2xl font-semibold">
            {scoreTrivia(
              answers,
              questions.map((item) => item.options.indexOf(item.correct))
            )}
            <span className="text-sm font-normal text-muted-foreground">/{questions.length}</span>
          </p>
          <p className="text-[11px] text-muted-foreground">
            {mode === "daily" ? "See you tomorrow" : "Nice round"}
          </p>
          {mode === "custom" ? (
            <button
              type="button"
              onClick={() => reset("custom")}
              className="rounded border border-border px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              New set
            </button>
          ) : null}
        </div>
      ) : (
        <>
          <p className="text-[11px] font-medium leading-snug">{question.question}</p>
          <div className="flex min-h-0 flex-1 flex-col justify-center gap-1">
            {question.options.map((option, optionIndex) => {
              const correctIndex = question.options.indexOf(question.correct);
              const isCorrect = optionIndex === correctIndex;
              const isChosen = optionIndex === chosen;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => selectOption(optionIndex)}
                  disabled={chosen !== null}
                  className={cn(
                    "rounded border px-2 py-1 text-left text-[11px] transition-colors",
                    chosen === null
                      ? "border-border text-foreground hover:bg-accent"
                      : isCorrect
                        ? "border-emerald-500 bg-emerald-500/15 text-emerald-500"
                        : isChosen
                          ? "border-destructive bg-destructive/10 text-destructive"
                          : "border-border text-muted-foreground"
                  )}
                >
                  {option}
                </button>
              );
            })}
          </div>
          <div className="flex items-center justify-between text-[10px] text-muted-foreground">
            <span>
              {index + 1}/{questions.length}
            </span>
            <button
              type="button"
              onClick={next}
              disabled={chosen === null}
              className="rounded border border-border px-2 py-0.5 font-medium transition-colors hover:bg-accent hover:text-foreground disabled:opacity-40"
            >
              {index >= questions.length - 1 ? "Finish" : "Next"}
            </button>
          </div>
        </>
      )}

      {celebration ? (
        <GameCelebration
          banner={celebration.banner}
          streak={celebration.streak}
          seed={`trivia:${todayKey}`}
          reducedMotion={reduceMotion}
          onDone={() => setCelebration(null)}
        />
      ) : null}
    </div>
  );
};

export default TriviaWidget;
