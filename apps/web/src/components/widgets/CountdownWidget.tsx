"use client";

import { cn } from "@/lib/utils";
import type { WidgetComponentProps } from "@/types/widget";

const CountdownWidget: React.FC<WidgetComponentProps> = ({ className }) => (
  <div
    className={cn(
      className,
      "flex h-full min-h-0 flex-col items-center justify-center text-xs text-muted-foreground"
    )}
  >
    Countdown
  </div>
);

export default CountdownWidget;
