"use client";

import { useMemo, useState } from "react";

import { cn } from "@/lib/utils";
import type { WidgetComponentProps } from "@/types/widget";

const PALETTE = [
  "#0ea5e9",
  "#8b5cf6",
  "#f59e0b",
  "#10b981",
  "#ef4444",
  "#ec4899",
  "#14b8a6",
  "#a3e635",
];

const DEFAULT_OPTIONS = ["Yes", "No", "Maybe"];

const DecisionWheelWidget: React.FC<WidgetComponentProps> = ({
  className,
  settings,
  onSettingsChange,
}) => {
  const stored = Array.isArray(settings?.options)
    ? (settings.options as unknown[]).filter((value): value is string => typeof value === "string")
    : [];
  const options = stored.length >= 2 ? stored : DEFAULT_OPTIONS;

  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");

  const slices = options.length;
  const sliceAngle = 360 / slices;

  const gradient = useMemo(
    () =>
      `conic-gradient(${options
        .map((_, index) => {
          const color = PALETTE[index % PALETTE.length];
          return `${color} ${index * sliceAngle}deg ${(index + 1) * sliceAngle}deg`;
        })
        .join(", ")})`,
    [options, sliceAngle]
  );

  const updateOptions = (next: string[]) => {
    onSettingsChange?.({ ...(settings ?? {}), options: next });
  };

  const spin = () => {
    if (spinning) return;
    const index = Math.floor(Math.random() * slices);
    const center = index * sliceAngle + sliceAngle / 2;
    const target = 360 * 5 + (360 - center);

    setSpinning(true);
    setResult(null);
    setRotation((current) => current + target);
    window.setTimeout(() => {
      setResult(options[index]);
      setSpinning(false);
    }, 1300);
  };

  const addOption = () => {
    const value = draft.trim();
    if (!value || options.length >= 8) return;
    updateOptions([...options, value]);
    setDraft("");
  };

  return (
    <div
      className={cn(
        className,
        "flex h-full min-h-0 flex-col items-center justify-center gap-2 [container-type:size]"
      )}
    >
      <div className="relative flex h-[min(60cqmin,18rem)] w-[min(60cqmin,18rem)] items-center justify-center">
        <span className="absolute -top-1.5 z-10 h-2.5 w-2.5 rotate-45 rounded-[1px] bg-foreground" />
        <button
          type="button"
          onClick={spin}
          disabled={spinning || editing}
          aria-label="Spin the wheel"
          className="h-full w-full rounded-full border-2 border-border shadow-sm transition-transform duration-1000 ease-out disabled:opacity-90"
          style={{ background: gradient, transform: `rotate(${rotation}deg)` }}
        />
      </div>

      <p className="h-5 text-sm font-semibold">{result ?? "Spin"}</p>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => setEditing((value) => !value)}
          className={cn(
            "rounded border px-1.5 py-0.5 text-[10px] font-medium transition-colors",
            editing
              ? "border-ring bg-accent text-foreground"
              : "border-border text-muted-foreground hover:text-foreground"
          )}
        >
          Options
        </button>
      </div>

      {editing ? (
        <div className="flex w-full max-w-[14rem] flex-col gap-1">
          <div className="flex flex-wrap justify-center gap-1">
            {options.map((option, index) => (
              <span
                key={`${option}-${index}`}
                className="flex items-center gap-1 rounded border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground"
              >
                {option}
                {options.length > 2 ? (
                  <button
                    type="button"
                    aria-label={`Remove ${option}`}
                    onClick={() => updateOptions(options.filter((_, i) => i !== index))}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    ×
                  </button>
                ) : null}
              </span>
            ))}
          </div>
          {options.length < 8 ? (
            <div className="flex gap-1">
              <input
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addOption();
                  }
                }}
                placeholder="Add option…"
                className="min-w-0 flex-1 rounded border border-border bg-background px-1.5 py-0.5 text-[10px] text-foreground outline-none placeholder:text-muted-foreground"
              />
              <button
                type="button"
                onClick={addOption}
                className="rounded border border-border px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                Add
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};

export default DecisionWheelWidget;
