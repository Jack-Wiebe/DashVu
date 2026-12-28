"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";

import { useOnClickOutside } from "@/hooks/use-on-click-outside";
import { cn, menuSurfaceClass } from "@/lib/utils";

type VerticalRect = { top: number; height: number };

/**
 * Places the results above the field when the field sits in the lower half of
 * its boundary (the enclosing widget section, or the viewport as a fallback).
 */
export function resolveComboboxPlacement(
  containerRect: VerticalRect,
  boundaryRect: VerticalRect | null
): "top" | "bottom" {
  const center = containerRect.top + containerRect.height / 2;
  if (boundaryRect && boundaryRect.height > 0) {
    return center > boundaryRect.top + boundaryRect.height / 2 ? "top" : "bottom";
  }
  if (typeof window !== "undefined" && window.innerHeight > 0) {
    return center > window.innerHeight / 2 ? "top" : "bottom";
  }
  return "bottom";
}

export interface SearchComboboxProps<T> {
  query: string;
  onQueryChange: (value: string) => void;
  results: readonly T[];
  getKey: (item: T) => string;
  getLabel: (item: T) => string;
  onSelect: (item: T) => void;
  renderAction?: (item: T) => ReactNode;
  open: boolean;
  onDismiss: () => void;
  onEscape?: () => void;
  onSubmit?: () => void;
  placeholder?: string;
  "aria-label"?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  inputRef?: RefObject<HTMLInputElement | null>;
  excludeRefs?: readonly { current: Element | null }[];
  className?: string;
  rowClassName?: string;
  inputClassName?: string;
  listClassName?: string;
  autoFocus?: boolean;
}

/**
 * Shared search combobox: input row with a dropdown results list. The wrapper
 * is `relative`, the list is `absolute z-30` on `menuSurfaceClass` (below the
 * field, or above it when the field sits in the lower half of its widget
 * section), and it dismisses on outside click / Esc (or a custom `onEscape`).
 */
export function SearchCombobox<T>({
  query,
  onQueryChange,
  results,
  getKey,
  getLabel,
  onSelect,
  renderAction,
  open,
  onDismiss,
  onEscape,
  onSubmit,
  placeholder,
  "aria-label": ariaLabel,
  leading,
  trailing,
  inputRef,
  excludeRefs,
  className,
  rowClassName,
  inputClassName,
  listClassName,
  autoFocus,
}: SearchComboboxProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [placement, setPlacement] = useState<"top" | "bottom">("bottom");

  useOnClickOutside(containerRef, (event) => {
    if (excludeRefs?.some((ref) => ref.current?.contains(event.target as Node))) return;
    onDismiss();
  });

  const updatePlacement = useCallback(() => {
    const node = containerRef.current;
    if (!node) return;
    const boundary = node.closest("section")?.getBoundingClientRect() ?? null;
    setPlacement(resolveComboboxPlacement(node.getBoundingClientRect(), boundary));
  }, []);

  useLayoutEffect(() => {
    if (!open || results.length === 0) {
      setPlacement("bottom");
      return;
    }
    updatePlacement();
    window.addEventListener("resize", updatePlacement);
    return () => window.removeEventListener("resize", updatePlacement);
  }, [open, results.length, query, updatePlacement]);

  const listVisible = open && results.length > 0;

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit?.();
        }}
        className={cn("flex items-center gap-1", rowClassName)}
      >
        {leading}
        <input
          ref={inputRef}
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Escape") return;
            event.preventDefault();
            if (onEscape) onEscape();
            else onDismiss();
          }}
          placeholder={placeholder}
          aria-label={ariaLabel ?? placeholder}
          autoFocus={autoFocus}
          className={cn(
            "min-w-0 flex-1 bg-transparent text-xs text-foreground outline-none placeholder:text-muted-foreground",
            inputClassName
          )}
        />
        {trailing}
      </form>

      {listVisible ? (
        <ul
          className={cn(
            "absolute left-0 z-30 w-full overflow-y-auto p-1",
            placement === "top" ? "bottom-full mb-1" : "top-full mt-1",
            listClassName ?? "max-h-56",
            menuSurfaceClass
          )}
        >
          {results.map((item) => (
            <li key={getKey(item)} className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onSelect(item)}
                className={cn(
                  "min-w-0 rounded-sm px-2 py-1 text-left text-xs text-foreground/80 transition-colors hover:bg-accent",
                  renderAction ? "flex-1 truncate" : "w-full"
                )}
              >
                {getLabel(item)}
              </button>
              {renderAction ? renderAction(item) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export default SearchCombobox;
