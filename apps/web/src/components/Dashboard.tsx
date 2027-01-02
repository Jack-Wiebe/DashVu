"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";

import { readScrollOffset, writeScrollOffset } from "@/lib/dashboard-scroll";

import { useDashboards } from "./DashboardsProvider";
import SortableWidget from "./SortableWidget";

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

const Dashboard = () => {
  const {
    ready,
    activeId,
    widgets,
    activeLoading,
    editMode,
    saving,
    moveWidget,
    removeWidget,
    resizeWidget,
    updateSettings,
    handleDragEnd,
  } = useDashboards();
  const [mounted, setMounted] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const [lastContentHeight, setLastContentHeight] = useState(0);
  const lastRestoredIdRef = useRef<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (activeLoading) return;
    const node = contentRef.current;
    if (!node) return;

    const measure = () => {
      const height = node.offsetHeight;
      if (height > 0) {
        setLastContentHeight((previous) => (previous === height ? previous : height));
      }
    };
    measure();

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [activeLoading, widgets]);

  useIsomorphicLayoutEffect(() => {
    if (!ready || !activeId || activeLoading) return;
    if (lastRestoredIdRef.current === activeId) return;

    const previousId = lastRestoredIdRef.current;
    lastRestoredIdRef.current = activeId;
    const offset = readScrollOffset(activeId);

    if (offset !== null) {
      window.scrollTo(0, offset);
    } else if (previousId !== null) {
      window.scrollTo(0, 0);
    }
  }, [ready, activeId, activeLoading]);

  useEffect(() => {
    if (!ready || !activeId || activeLoading) return;

    const dashboardId = activeId;
    let latestOffset = window.scrollY;
    let frame: number | null = null;

    const flush = () => {
      if (frame !== null) {
        window.cancelAnimationFrame(frame);
        frame = null;
      }
      writeScrollOffset(dashboardId, latestOffset);
    };

    const handleScroll = () => {
      latestOffset = window.scrollY;
      if (frame !== null) return;
      frame = window.requestAnimationFrame(() => {
        frame = null;
        writeScrollOffset(dashboardId, latestOffset);
      });
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") flush();
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      flush();
    };
  }, [ready, activeId, activeLoading]);

  if (!ready || !activeId) return null;

  const placeholderHeight = activeLoading && lastContentHeight > 0 ? lastContentHeight : undefined;

  return (
    <div className="py-8">
      <div
        ref={contentRef}
        data-dashboard-content
        style={placeholderHeight ? { minHeight: placeholderHeight } : undefined}
      >
        {activeLoading ? (
          <div className="grid grid-cols-1 gap-8 text-foreground md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="h-96 animate-pulse rounded-md border border-border bg-muted/40"
              />
            ))}
          </div>
        ) : widgets.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-md border border-dashed border-border p-10 text-center text-sm text-foreground/80">
            <p>No widgets yet.</p>
            <p>
              {editMode
                ? "Use Add widget to build your dashboard."
                : "Click Edit to start adding widgets to your dashboard."}
            </p>
          </div>
        ) : mounted ? (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={widgets.map((widget) => widget.id)}
              strategy={rectSortingStrategy}
            >
              <div className="grid auto-rows-[24rem] grid-cols-1 gap-8 text-foreground md:grid-cols-2 lg:grid-cols-3">
                {widgets.map((widget, index) => (
                  <SortableWidget
                    key={`${widget.id}-${index}`}
                    widget={widget}
                    editMode={editMode}
                    saving={saving}
                    index={index}
                    total={widgets.length}
                    onMove={moveWidget}
                    onRemove={removeWidget}
                    onResize={resizeWidget}
                    onSettingsChange={updateSettings}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        ) : (
          <div className="grid auto-rows-[24rem] grid-cols-1 gap-8 text-foreground md:grid-cols-2 lg:grid-cols-3">
            {widgets.map((widget, index) => (
              <SortableWidget
                key={`${widget.id}-${index}`}
                widget={widget}
                editMode={editMode}
                saving={saving}
                index={index}
                total={widgets.length}
                onMove={moveWidget}
                onRemove={removeWidget}
                onResize={resizeWidget}
                onSettingsChange={updateSettings}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
