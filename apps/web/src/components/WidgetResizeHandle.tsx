"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { createPortal } from "react-dom";
import { Grip } from "lucide-react";
import { MAX_WIDGET_HEIGHT, MAX_WIDGET_WIDTH, type WidgetSize } from "@dashvu/validators";
import {
  maxResizeWidth,
  parseWidgetSize,
  resizeFromKey,
  resizeOutlineFromPointer,
  resizeStartColumn,
  widgetSize,
  type WidgetResizeMetrics,
  type WidgetResizeOutline,
} from "@dashvu/core";

import { cn } from "@/lib/utils";

interface WidgetResizeHandleProps {
  size: WidgetSize;
  disabled?: boolean;
  onResize: (size: WidgetSize) => void;
}

interface DragMetrics extends WidgetResizeMetrics {
  startX: number;
  startY: number;
  left: number;
  top: number;
}

interface ResizePreview {
  token: WidgetSize;
  left: number;
  top: number;
  width: number;
  height: number;
  pointerX: number;
  pointerY: number;
  snapped: boolean;
}

const readMetrics = (handle: HTMLElement, size: WidgetSize): DragMetrics | null => {
  const section = handle.closest("section");
  const grid = section?.parentElement;
  if (!section || !grid) return null;

  const gridStyle = window.getComputedStyle(grid);
  const columns = Math.max(
    1,
    gridStyle.gridTemplateColumns.split(" ").filter((entry) => entry.trim()).length
  );
  const gapX = parseFloat(gridStyle.columnGap) || 0;
  const gapY = parseFloat(gridStyle.rowGap) || 0;
  const rect = section.getBoundingClientRect();
  const gridRect = grid.getBoundingClientRect();
  const span = parseWidgetSize(size);
  const renderedWidth = Math.max(1, Math.min(span.width, columns));
  const cellWidth = (rect.width + gapX) / renderedWidth;
  const cellHeight = span.height > 0 ? (rect.height + gapY) / span.height : rect.height;
  const startColumn = resizeStartColumn(rect.left - gridRect.left, cellWidth);

  return {
    startWidth: renderedWidth,
    startHeight: span.height,
    startX: 0,
    startY: 0,
    cellWidth,
    cellHeight,
    gapX,
    gapY,
    maxWidth: maxResizeWidth(columns, startColumn, MAX_WIDGET_WIDTH),
    maxHeight: MAX_WIDGET_HEIGHT,
    left: rect.left,
    top: rect.top,
  };
};

const WidgetResizeHandle = ({ size, disabled, onResize }: WidgetResizeHandleProps) => {
  const [dragging, setDragging] = useState(false);
  const [preview, setPreview] = useState<ResizePreview | null>(null);
  const handleRef = useRef<HTMLDivElement>(null);
  const metricsRef = useRef<DragMetrics | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const latestRef = useRef<WidgetSize | null>(null);

  const resetDrag = useCallback(() => {
    const handle = handleRef.current;
    const pointerId = pointerIdRef.current;
    if (handle && pointerId !== null && handle.hasPointerCapture?.(pointerId)) {
      handle.releasePointerCapture?.(pointerId);
    }
    pointerIdRef.current = null;
    metricsRef.current = null;
    latestRef.current = null;
    setDragging(false);
    setPreview(null);
  }, []);

  useEffect(() => {
    if (!dragging) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      resetDrag();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [dragging, resetDrag]);

  const showPreview = (
    metrics: DragMetrics,
    outline: WidgetResizeOutline,
    x: number,
    y: number
  ) => {
    const token = widgetSize(outline.target.width, outline.target.height);
    latestRef.current = token;
    setPreview({
      token,
      left: metrics.left,
      top: metrics.top,
      width: outline.widthPx,
      height: outline.heightPx,
      pointerX: x,
      pointerY: y,
      snapped: outline.snapped,
    });
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled || event.button !== 0) return;
    const metrics = readMetrics(event.currentTarget, size);
    if (!metrics) return;

    event.preventDefault();
    event.stopPropagation();
    metricsRef.current = { ...metrics, startX: event.clientX, startY: event.clientY };
    pointerIdRef.current = event.pointerId;
    latestRef.current = null;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setDragging(true);
    showPreview(
      metrics,
      resizeOutlineFromPointer(metrics, { x: 0, y: 0 }),
      event.clientX,
      event.clientY
    );
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const metrics = metricsRef.current;
    if (!dragging || !metrics) return;

    const outline = resizeOutlineFromPointer(metrics, {
      x: event.clientX - metrics.startX,
      y: event.clientY - metrics.startY,
    });
    showPreview(metrics, outline, event.clientX, event.clientY);
  };

  const handlePointerUp = () => {
    if (!dragging) return;
    const latest = latestRef.current;
    resetDrag();
    if (latest && latest !== size) onResize(latest);
  };

  const handlePointerCancel = () => {
    if (!dragging) return;
    resetDrag();
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const metrics = readMetrics(event.currentTarget, size);
    const maxWidth = metrics?.maxWidth ?? MAX_WIDGET_WIDTH;
    const next = resizeFromKey(parseWidgetSize(size), event.key, maxWidth, MAX_WIDGET_HEIGHT);
    if (!next) return;

    event.preventDefault();
    const token = widgetSize(next.width, next.height);
    if (token !== size) onResize(token);
  };

  return (
    <>
      <div
        ref={handleRef}
        role="separator"
        aria-label={`Resize widget (currently ${size})`}
        aria-orientation="horizontal"
        tabIndex={0}
        title="Drag to resize"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onKeyDown={handleKeyDown}
        className={cn(
          "absolute bottom-1 right-1 z-10 flex h-4 w-4 touch-none items-center justify-center rounded text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus:outline-none focus:ring-1 focus:ring-ring",
          dragging ? "bg-accent text-foreground" : null,
          disabled ? "pointer-events-none opacity-30" : "cursor-nwse-resize"
        )}
      >
        <Grip className="h-3 w-3 -rotate-45" />
      </div>

      {preview && typeof document !== "undefined"
        ? createPortal(
            <>
              <div
                data-resize-preview="outline"
                data-snapped={preview.snapped ? "true" : "false"}
                aria-hidden="true"
                className={cn(
                  "pointer-events-none fixed z-40 rounded-md border-2 transition-[border-color,box-shadow,background-color] duration-100",
                  preview.snapped
                    ? "border-primary bg-primary/10 ring-2 ring-primary/30"
                    : "border-dashed border-primary/50 bg-primary/5"
                )}
                style={{
                  left: preview.left,
                  top: preview.top,
                  width: preview.width,
                  height: preview.height,
                }}
              />
              <div
                data-resize-preview="badge"
                className="pointer-events-none fixed z-40 rounded bg-primary px-1.5 py-0.5 text-xs font-medium text-primary-foreground shadow"
                style={{ left: preview.pointerX + 12, top: preview.pointerY + 12 }}
              >
                {preview.token}
              </div>
            </>,
            document.body
          )
        : null}
    </>
  );
};

export default WidgetResizeHandle;
