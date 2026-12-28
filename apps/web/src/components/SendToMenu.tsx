"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Share } from "lucide-react";
import type { TransferPayload } from "@dashvu/core";

import { cn, menuSurfaceClass } from "@/lib/utils";
import { useTransferShare } from "@/hooks/use-transfer-share";

interface SendToMenuProps {
  payload: TransferPayload;
  className?: string;
  /** Notes instance to hide from targets (sharing from within itself). */
  sourceGroupId?: string | null;
  onOpenChange?: (open: boolean) => void;
}

interface MenuMetrics {
  placement: "top" | "bottom";
  maxHeight?: number;
}

const MENU_GAP = 4;

function findScrollParent(node: HTMLElement): HTMLElement | null {
  let parent = node.parentElement;
  while (parent && parent !== document.body && parent !== document.documentElement) {
    const style = window.getComputedStyle(parent);
    const overflowY = style.overflowY;
    if (overflowY === "auto" || overflowY === "scroll" || overflowY === "hidden") return parent;
    parent = parent.parentElement;
  }
  return null;
}

/**
 * Share menu: lists compatible receiver instances on the current dashboard and
 * dispatches through each receiver's own mutations. Hidden when no compatible
 * receiver is on the dashboard.
 *
 * The menu is absolutely positioned inside the trigger's relative wrapper so
 * it scrolls naturally with the button. On open/resize it flips above/below
 * and caps its height against the nearest scroll container's visible box.
 *
 * The trigger only toggles the menu; sending happens solely from a receiver
 * button's click handler, so opening the menu can never trigger a send.
 */
const SendToMenu = ({ payload, className, sourceGroupId, onOpenChange }: SendToMenuProps) => {
  const { targets, pending, send } = useTransferShare(payload, {
    excludeGroupId: sourceGroupId,
  });
  const [open, setOpen] = useState(false);
  const [metrics, setMetrics] = useState<MenuMetrics | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const onOpenChangeRef = useRef(onOpenChange);
  onOpenChangeRef.current = onOpenChange;
  const hasTargets = targets.length > 0;

  const setMenuOpen = useCallback((next: boolean) => {
    setOpen(next);
    onOpenChangeRef.current?.(next);
  }, []);

  const updatePlacement = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const triggerRect = trigger.getBoundingClientRect();
    const scrollParent = findScrollParent(trigger);
    let topBound = 0;
    let bottomBound = window.innerHeight;
    if (scrollParent) {
      const boundary = scrollParent.getBoundingClientRect();
      topBound = Math.max(0, boundary.top);
      bottomBound = Math.min(window.innerHeight, boundary.bottom);
    }
    const menu = menuRef.current;
    const naturalHeight = menu
      ? Math.max(menu.scrollHeight || 0, menu.getBoundingClientRect().height || 0)
      : 0;
    const availableBelow = bottomBound - triggerRect.bottom - MENU_GAP;
    const availableAbove = triggerRect.top - topBound - MENU_GAP;
    const placement: "top" | "bottom" =
      naturalHeight > 0 && availableBelow < naturalHeight && availableAbove > availableBelow
        ? "top"
        : "bottom";
    const available = placement === "bottom" ? availableBelow : availableAbove;
    const maxHeight =
      naturalHeight > 0 && available < naturalHeight
        ? Math.max(0, Math.floor(available))
        : undefined;
    setMetrics({ placement, maxHeight });
  }, []);

  useLayoutEffect(() => {
    if (!open || !hasTargets) {
      setMetrics(null);
      return;
    }
    updatePlacement();
  }, [open, hasTargets, updatePlacement]);

  useEffect(() => {
    if (!open || !hasTargets) return;

    const handleResize = () => updatePlacement();
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (wrapperRef.current?.contains(target)) return;
      setMenuOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setMenuOpen(false);
      triggerRef.current?.focus();
    };

    window.addEventListener("resize", handleResize);
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("resize", handleResize);
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, hasTargets, setMenuOpen, updatePlacement]);

  if (!hasTargets) return null;

  const placement = metrics?.placement ?? "bottom";

  return (
    <div ref={wrapperRef} className={cn("relative inline-flex", className)}>
      <button
        ref={triggerRef}
        type="button"
        aria-label="Share"
        title="Share"
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={pending}
        onClick={(event) => {
          event.stopPropagation();
          setMenuOpen(!open);
        }}
        className="rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-50"
      >
        <Share className="h-3.5 w-3.5" />
      </button>
      {open ? (
        <div
          ref={menuRef}
          role="menu"
          aria-label="Share to"
          style={{
            visibility: metrics ? "visible" : "hidden",
            maxHeight: metrics?.maxHeight !== undefined ? `${metrics.maxHeight}px` : undefined,
          }}
          className={cn(
            "absolute right-0 z-30 min-w-[10rem] overflow-y-auto p-1",
            placement === "top" ? "bottom-full mb-1" : "top-full mt-1",
            menuSurfaceClass
          )}
        >
          <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground">Share to…</div>
          {targets.map((target, index) => (
            <button
              key={target.groupId}
              type="button"
              role="menuitem"
              autoFocus={index === 0}
              disabled={pending}
              onClick={() => {
                setMenuOpen(false);
                void send(target);
              }}
              className="relative flex w-full cursor-pointer select-none items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm outline-none transition-colors hover:bg-accent focus:bg-accent disabled:pointer-events-none disabled:opacity-50"
            >
              {target.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
};

export default SendToMenu;
