import React from "react";

import { cn } from "@/lib/utils";
import { WIDGET_REGISTRY, widgetSizeClasses } from "@/lib/widget-registry";
import type { WidgetConfig } from "@/types/widget";
import WidgetBoundary from "./WidgetBoundary";

const WidgetSkeleton = () => (
  <div className="flex h-full flex-col gap-2">
    <div className="h-4 w-24 animate-pulse rounded bg-muted" />
    <div className="min-h-0 flex-1 animate-pulse rounded bg-muted/60" />
  </div>
);

const Widget: React.FC<{
  config: WidgetConfig;
  actions?: React.ReactNode;
  resizeHandle?: React.ReactNode;
  style?: React.CSSProperties;
  innerRef?: React.Ref<HTMLElement>;
  onSettingsChange?: (settings: Record<string, unknown>) => void;
  pending?: boolean;
  index?: number;
}> = ({ config, actions, resizeHandle, style, innerRef, onSettingsChange, pending, index }) => {
  const definition = WIDGET_REGISTRY[config.kind];

  if (!definition) {
    return (
      <section
        ref={innerRef}
        style={style}
        className={cn(
          "relative flex flex-col items-center justify-center rounded-md border border-dashed border-border p-4 text-sm text-foreground/80",
          widgetSizeClasses(config.size)
        )}
      >
        Unknown widget: {config.kind}
      </section>
    );
  }

  const { Icon, Type } = definition;

  return (
    <section
      ref={innerRef}
      style={style}
      data-widget-id={config.id}
      className={cn(
        "relative isolate flex flex-col rounded-md border border-border p-4",
        widgetSizeClasses(config.size)
      )}
    >
      <header className="mb-3 flex items-center gap-2">
        {Icon ? <Icon className="h-5 w-5" /> : null}
        {config.title ? <h2 className="text-sm font-medium">{config.title}</h2> : null}
        {actions ? <div className="ml-auto flex items-center gap-1">{actions}</div> : null}
      </header>

      <div className="min-h-0 flex-1">
        {pending ? (
          <WidgetSkeleton />
        ) : (
          <WidgetBoundary>
            <React.Suspense fallback={<WidgetSkeleton />}>
              <Type
                key={`${config.id}:${config.groupId ?? "pending"}`}
                widgetId={config.id}
                groupId={config.groupId}
                className="h-full"
                size={config.size}
                settings={config.settings}
                onSettingsChange={onSettingsChange}
                index={index}
              />
            </React.Suspense>
          </WidgetBoundary>
        )}
      </div>
      {resizeHandle}
    </section>
  );
};

export default Widget;
