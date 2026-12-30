"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useSession } from "next-auth/react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";
import { useDashboards } from "./DashboardsProvider";
import { usePreferences } from "./PreferencesProvider";
import { Button } from "./ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";

const WelcomeArt = () => (
  <div aria-hidden="true" className="pointer-events-none grid select-none grid-cols-3 gap-2">
    {[
      "from-primary/30",
      "from-sky-400/30",
      "from-amber-400/30",
      "from-emerald-400/30",
      "from-rose-400/30",
      "from-violet-400/30",
    ].map((tone, index) => (
      <div
        key={tone}
        className={cn(
          "flex h-16 flex-col gap-1.5 rounded-md border border-border bg-gradient-to-br to-transparent p-2",
          tone
        )}
      >
        <span className="h-2 w-8 rounded bg-foreground/30" />
        <span className="h-2 w-full rounded bg-foreground/10" />
        <span className="h-2 w-2/3 rounded bg-foreground/10" />
        {index === 0 ? <span className="mt-auto h-3 w-full rounded bg-primary/50" /> : null}
      </div>
    ))}
  </div>
);

const TabsArt = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none select-none rounded-md border border-border p-3"
  >
    <div className="flex items-center gap-1.5 border-b border-border pb-2">
      <span className="h-2 w-8 rounded bg-foreground/20" />
      <span className="rounded bg-accent px-2 py-1 text-[10px] text-foreground">Home</span>
      <span className="rounded px-2 py-1 text-[10px] text-muted-foreground">Work</span>
      <span className="flex h-4 w-4 items-center justify-center rounded border border-dashed border-border text-[10px] text-muted-foreground">
        +
      </span>
    </div>
    <div className="mt-3 grid grid-cols-2 gap-2">
      <div className="h-14 rounded border border-border bg-muted/40" />
      <div className="h-14 rounded border border-border bg-muted/40" />
    </div>
  </div>
);

const EditArt = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none select-none rounded-md border border-border p-3"
  >
    <div className="flex items-center justify-between gap-2">
      <span className="flex items-center gap-1.5 text-[10px] font-medium text-foreground">
        <span className="h-2 w-2 rounded-full bg-primary" />
        DashVu
      </span>
      <div className="flex items-center gap-1.5">
        <span className="rounded border border-border px-2 py-1 text-[10px] text-foreground">
          Edit
        </span>
        <span className="flex items-center gap-1 rounded bg-primary px-2 py-1 text-[10px] text-primary-foreground">
          + Add widget
        </span>
      </div>
    </div>
    <div className="mt-3 flex flex-col gap-1.5 rounded-md border border-border bg-muted/30 p-2">
      <span className="text-[10px] font-medium text-foreground">Productivity</span>
      <div className="flex gap-1.5">
        <span className="h-5 flex-1 rounded bg-background" />
        <span className="h-5 flex-1 rounded bg-background" />
        <span className="h-5 flex-1 rounded bg-background" />
      </div>
    </div>
  </div>
);

const ResizeArt = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none select-none rounded-md border border-border p-3"
  >
    <div className="relative h-24 rounded-md border-2 border-primary/60 bg-primary/5">
      <span className="absolute left-2 top-2 h-2 w-12 rounded bg-foreground/30" />
      <span className="absolute left-2 top-6 h-2 w-20 rounded bg-foreground/10" />
      <span className="absolute bottom-1 right-1 flex h-5 w-5 items-center justify-center rounded bg-accent text-[10px] text-foreground">
        ⤡
      </span>
      <span className="absolute -right-2 -top-2 rounded bg-primary px-1.5 py-0.5 text-[10px] font-medium text-primary-foreground">
        2×2
      </span>
    </div>
    <div className="mt-2 flex items-center gap-1.5 text-[10px] text-muted-foreground">
      <span className="rounded border border-border px-1.5 py-0.5">Drag</span>
      <span className="rounded border border-border px-1.5 py-0.5">Resize</span>
      <span className="rounded border border-border px-1.5 py-0.5">Settings</span>
    </div>
  </div>
);

const PersonalizeArt = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none select-none rounded-md border border-border p-3"
  >
    <div className="grid grid-cols-3 gap-2">
      {["bg-background", "bg-slate-700", "bg-zinc-900"].map((tone) => (
        <div key={tone} className={cn("h-16 rounded-md border border-border", tone)}>
          <span className="m-2 block h-2 w-8 rounded bg-foreground/30" />
          <span className="mx-2 block h-2 w-10 rounded bg-foreground/10" />
        </div>
      ))}
    </div>
    <div className="mt-3 flex items-center justify-between text-[10px] text-muted-foreground">
      <span>Theme</span>
      <span className="flex gap-1">
        <span className="h-3 w-3 rounded-full bg-primary" />
        <span className="h-3 w-3 rounded-full bg-sky-400" />
        <span className="h-3 w-3 rounded-full bg-amber-400" />
      </span>
    </div>
  </div>
);

interface QuickStartStep {
  title: string;
  description: string;
  illustration: ReactNode;
}

const STEPS: QuickStartStep[] = [
  {
    title: "Welcome to DashVu",
    description:
      "Your personal dashboard for the widgets you use every day. Here is a quick tour of the essentials.",
    illustration: <WelcomeArt />,
  },
  {
    title: "Dashboards & tabs",
    description:
      "Organise widgets across multiple dashboards. Switch tabs in the top bar, and add, rename, reorder, or delete them in edit mode.",
    illustration: <TabsArt />,
  },
  {
    title: "Edit mode & adding widgets",
    description:
      "Click Edit to unlock layout controls, then use Add widget to drop any widget onto your dashboard.",
    illustration: <EditArt />,
  },
  {
    title: "Arrange, resize & configure",
    description:
      "Drag widgets to reorder, resize from the corner handle or widget settings, and configure each instance from its settings button.",
    illustration: <ResizeArt />,
  },
  {
    title: "Make it yours",
    description: "Pick a theme, tune motion, and replay this tour anytime from Settings.",
    illustration: <PersonalizeArt />,
  },
];

const QuickStartWizard = () => {
  const { data: session } = useSession();
  const { ready, setEditMode } = useDashboards();
  const { quickStartDone, quickStartOpen, openQuickStart, closeQuickStart, markQuickStartDone } =
    usePreferences();
  const [step, setStep] = useState(0);

  const signedIn = Boolean(session) && ready;

  useEffect(() => {
    if (signedIn && !quickStartDone) openQuickStart();
  }, [signedIn, quickStartDone, openQuickStart]);

  useEffect(() => {
    if (quickStartOpen) setStep(0);
  }, [quickStartOpen]);

  const dismiss = (enterEditMode = false) => {
    markQuickStartDone();
    closeQuickStart();
    if (enterEditMode) setEditMode(true);
  };

  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;

  return (
    <Dialog
      open={quickStartOpen}
      onOpenChange={(open) => {
        if (!open) dismiss();
      }}
    >
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{current.title}</DialogTitle>
          <DialogDescription>{current.description}</DialogDescription>
        </DialogHeader>

        <div className="py-2">{current.illustration}</div>

        <DialogFooter className="flex-row items-center justify-between gap-2">
          <Button type="button" size="sm" variant="ghost" onClick={() => dismiss()}>
            Skip
          </Button>
          <div className="flex items-center gap-2">
            <div
              role="group"
              aria-label={`Step ${step + 1} of ${STEPS.length}`}
              className="mr-1 flex items-center gap-1.5"
            >
              {STEPS.map((entry, index) => (
                <span
                  key={entry.title}
                  aria-hidden="true"
                  className={cn(
                    "h-1.5 w-1.5 rounded-full transition-colors",
                    index === step ? "bg-primary" : "bg-border"
                  )}
                />
              ))}
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={step === 0}
              onClick={() => setStep((value) => Math.max(0, value - 1))}
            >
              <ChevronLeft className="mr-1 h-4 w-4" />
              Back
            </Button>
            {isLast ? (
              <Button type="button" size="sm" onClick={() => dismiss(true)}>
                Start building
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                onClick={() => setStep((value) => Math.min(STEPS.length - 1, value + 1))}
              >
                Next
                <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default QuickStartWizard;
