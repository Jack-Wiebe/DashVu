import type { WidgetSpan } from "./widget-size";

export interface WidgetResizeMetrics {
  startWidth: number;
  startHeight: number;
  cellWidth: number;
  cellHeight: number;
  gapX: number;
  gapY: number;
  maxWidth: number;
  maxHeight: number;
}

export interface WidgetResizeDelta {
  x: number;
  y: number;
}

export interface WidgetResizeOutline {
  widthPx: number;
  heightPx: number;
  snapped: boolean;
  target: WidgetSpan;
}

const SNAP_TOLERANCE_PX = 12;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
const positiveOrOne = (value: number) => (value > 0 ? value : 1);

export function resizeFromPointer(
  metrics: WidgetResizeMetrics,
  delta: WidgetResizeDelta
): WidgetSpan {
  const cellWidth = metrics.cellWidth > 0 ? metrics.cellWidth : 1;
  const cellHeight = metrics.cellHeight > 0 ? metrics.cellHeight : 1;
  const width = clamp(metrics.startWidth + Math.round(delta.x / cellWidth), 1, metrics.maxWidth);
  const height = clamp(
    metrics.startHeight + Math.round(delta.y / cellHeight),
    1,
    metrics.maxHeight
  );

  return { width, height };
}

export function resizeFromKey(
  start: WidgetSpan,
  key: string,
  maxWidth: number,
  maxHeight: number
): WidgetSpan | null {
  let width = start.width;
  let height = start.height;

  if (key === "ArrowRight") width = clamp(width + 1, 1, maxWidth);
  else if (key === "ArrowLeft") width = clamp(width - 1, 1, maxWidth);
  else if (key === "ArrowUp") height = clamp(height + 1, 1, maxHeight);
  else if (key === "ArrowDown") height = clamp(height - 1, 1, maxHeight);
  else return null;

  return { width, height };
}

export function resizePreviewSize(
  metrics: Pick<WidgetResizeMetrics, "cellWidth" | "cellHeight" | "gapX" | "gapY">,
  target: WidgetSpan
): { width: number; height: number } {
  return {
    width: Math.max(0, target.width * metrics.cellWidth - metrics.gapX),
    height: Math.max(0, target.height * metrics.cellHeight - metrics.gapY),
  };
}

export function resizeOutlineFromPointer(
  metrics: WidgetResizeMetrics,
  delta: WidgetResizeDelta
): WidgetResizeOutline {
  const cellWidth = positiveOrOne(metrics.cellWidth);
  const cellHeight = positiveOrOne(metrics.cellHeight);
  const normalized = { ...metrics, cellWidth, cellHeight };
  const minWidth = Math.max(0, cellWidth - metrics.gapX);
  const minHeight = Math.max(0, cellHeight - metrics.gapY);
  const maxWidthPx = Math.max(minWidth, metrics.maxWidth * cellWidth - metrics.gapX);
  const maxHeightPx = Math.max(minHeight, metrics.maxHeight * cellHeight - metrics.gapY);
  const start = resizePreviewSize(normalized, {
    width: metrics.startWidth,
    height: metrics.startHeight,
  });
  const target = resizeFromPointer(metrics, delta);
  const snappedSize = resizePreviewSize(normalized, target);
  const widthPx = clamp(start.width + delta.x, minWidth, maxWidthPx);
  const heightPx = clamp(start.height + delta.y, minHeight, maxHeightPx);

  return {
    widthPx,
    heightPx,
    snapped:
      Math.abs(widthPx - snappedSize.width) <= SNAP_TOLERANCE_PX &&
      Math.abs(heightPx - snappedSize.height) <= SNAP_TOLERANCE_PX,
    target,
  };
}

export function maxResizeWidth(columns: number, startColumn: number, limit: number): number {
  const remaining = Math.max(1, columns - Math.max(0, startColumn));
  return Math.max(1, Math.min(limit, remaining));
}

export function resizeStartColumn(offsetX: number, cellPitch: number): number {
  if (cellPitch <= 0) return 0;
  return Math.max(0, Math.round(offsetX / cellPitch));
}
