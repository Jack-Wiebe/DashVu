"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { Globe, GripVertical, Loader2, MoreVertical, Plus, Upload, X } from "lucide-react";
import { normalizeBookmarkUrl, parseBookmarksHtml, type ImportedBookmark } from "@dashvu/core";

import { useOnClickOutside } from "@/hooks/use-on-click-outside";
import { useToast } from "@/hooks/use-toast";
import { trpc } from "@/lib/trpc/client";
import { cn, menuSurfaceClass } from "@/lib/utils";
import type { WidgetComponentProps } from "@/types/widget";

interface BookmarkView {
  id: string;
  title: string;
  url: string;
  faviconUrl: string | null;
  position: number;
}

const menuItemClass =
  "flex w-full items-center rounded-sm px-2 py-1.5 text-left text-xs text-foreground transition-colors hover:bg-accent disabled:pointer-events-none disabled:opacity-40";

function BookmarkFavicon({ bookmark }: { bookmark: BookmarkView }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [bookmark.id, bookmark.url, bookmark.faviconUrl]);

  if (failed) return <Globe className="h-7 w-7 text-muted-foreground" />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/api/bookmark-icon?id=${encodeURIComponent(bookmark.id)}`}
      alt=""
      onError={() => setFailed(true)}
      className="h-7 w-7 rounded-sm object-contain"
    />
  );
}

function BookmarkTile({
  bookmark,
  dragDisabled,
  onEdit,
  onDelete,
}: {
  bookmark: BookmarkView;
  dragDisabled: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: bookmark.id,
    disabled: dragDisabled,
  });
  useOnClickOutside(containerRef, () => setMenuOpen(false));

  return (
    <div ref={containerRef} className="group/tile relative">
      <div
        ref={setNodeRef}
        style={{
          transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
          transition,
        }}
        className={cn(isDragging && "z-10 opacity-60")}
      >
        <a
          href={bookmark.url}
          target="_blank"
          rel="noreferrer"
          title={`${bookmark.title}\n${bookmark.url}`}
          className="flex min-h-[86px] flex-col items-center justify-center gap-1.5 rounded-md border border-border bg-muted/30 p-2 pt-4 text-center transition-colors hover:border-ring hover:bg-accent/70 focus-visible:border-ring focus-visible:outline-none"
        >
          <BookmarkFavicon bookmark={bookmark} />
          <span className="w-full truncate text-[11px] leading-tight text-foreground">
            {bookmark.title}
          </span>
        </a>

        <button
          type="button"
          aria-label={`Drag ${bookmark.title}`}
          title="Drag to reorder"
          disabled={dragDisabled}
          className={cn(
            "absolute left-1 top-1 rounded p-0.5 text-muted-foreground touch-none transition-opacity hover:bg-accent hover:text-foreground",
            dragDisabled ? "cursor-default opacity-0" : "cursor-grab active:cursor-grabbing"
          )}
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-3 w-3" />
        </button>

        <button
          type="button"
          aria-label={`Options for ${bookmark.title}`}
          title="Options"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={(event) => {
            event.stopPropagation();
            setMenuOpen((open) => !open);
          }}
          className="absolute right-1 top-1 rounded p-0.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <MoreVertical className="h-3 w-3" />
        </button>

        {menuOpen ? (
          <div
            role="menu"
            aria-label={`Options for ${bookmark.title}`}
            className={cn("absolute right-0 top-full z-30 mt-1 w-28 p-1", menuSurfaceClass)}
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                onEdit();
              }}
              className={menuItemClass}
            >
              Edit
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                onDelete();
              }}
              className={cn(menuItemClass, "text-red-400 hover:text-red-300")}
            >
              Delete
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

const BookmarksWidget: React.FC<WidgetComponentProps> = ({ className, groupId }) => {
  const { toast } = useToast();
  const utils = trpc.useUtils();
  const groupScope = groupId ?? "";
  const [filter, setFilter] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [pending, setPending] = useState(false);
  const [importing, setImporting] = useState<{ done: number; total: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const query = trpc.bookmarks.list.useQuery(
    { groupId: groupScope },
    { enabled: Boolean(groupId) }
  );
  const items = useMemo<BookmarkView[]>(() => (query.data ?? []) as BookmarkView[], [query.data]);
  const filtered = useMemo(() => {
    const normalized = filter.trim().toLowerCase();
    if (!normalized) return items;
    return items.filter((item) => `${item.title} ${item.url}`.toLowerCase().includes(normalized));
  }, [filter, items]);

  const createBookmark = trpc.bookmarks.create.useMutation();
  const updateBookmark = trpc.bookmarks.update.useMutation();
  const removeBookmark = trpc.bookmarks.remove.useMutation();
  const reorderBookmarks = trpc.bookmarks.reorder.useMutation();

  const resetForm = () => {
    setEditingId(null);
    setUrl("");
    setTitle("");
    setAddOpen(false);
  };

  const openAdd = () => {
    resetForm();
    setAddOpen(true);
  };

  const openEdit = (bookmark: BookmarkView) => {
    setEditingId(bookmark.id);
    setUrl(bookmark.url);
    setTitle(bookmark.title);
    setAddOpen(true);
  };

  const submit = async () => {
    const trimmedUrl = url.trim();
    if (!trimmedUrl || pending || !groupId) return;
    setPending(true);
    try {
      if (editingId) {
        await updateBookmark.mutateAsync({
          id: editingId,
          url: trimmedUrl,
          ...(title.trim() ? { title: title.trim() } : {}),
        });
      } else {
        await createBookmark.mutateAsync({
          groupId,
          url: trimmedUrl,
          ...(title.trim() ? { title: title.trim() } : {}),
        });
      }
      resetForm();
      await utils.bookmarks.list.invalidate({ groupId });
    } catch (error) {
      const message =
        error instanceof Error && /already exists/i.test(error.message)
          ? "Bookmark already exists"
          : editingId
            ? "Could not update bookmark"
            : "Could not add bookmark";
      toast({ variant: "destructive", title: message });
    } finally {
      setPending(false);
    }
  };

  const importEntries = async (entries: ImportedBookmark[]) => {
    if (!groupId || entries.length === 0) return;
    const existing = new Set(items.map((item) => normalizeBookmarkUrl(item.url)).filter(Boolean));
    const unique = entries.filter((entry) => {
      if (existing.has(entry.url)) return false;
      existing.add(entry.url);
      return true;
    });
    let created = 0;
    let failed = 0;
    setImporting({ done: 0, total: unique.length });
    for (let index = 0; index < unique.length; index += 1) {
      const entry = unique[index];
      try {
        await createBookmark.mutateAsync({
          groupId,
          url: entry.url,
          title: entry.title,
        });
        created += 1;
      } catch {
        failed += 1;
      }
      setImporting({ done: index + 1, total: unique.length });
    }
    setImporting(null);
    await utils.bookmarks.list.invalidate({ groupId });
    const skipped = entries.length - unique.length;
    toast({
      title: `Imported ${created} bookmark${created === 1 ? "" : "s"}`,
      description:
        skipped + failed > 0
          ? `${skipped} duplicate${skipped === 1 ? "" : "s"} skipped, ${failed} failed.`
          : undefined,
    });
  };

  const handleFile = async (file: File | null) => {
    if (!file) return;
    try {
      const text = await file.text();
      const entries = parseBookmarksHtml(text);
      if (entries.length === 0) {
        toast({ title: "No bookmarks found in that file" });
        return;
      }
      await importEntries(entries);
    } catch {
      toast({ variant: "destructive", title: "Could not import bookmarks" });
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    if (!groupId) return;
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = items.findIndex((item) => item.id === active.id);
    const newIndex = items.findIndex((item) => item.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    const nextIds = arrayMove(items, oldIndex, newIndex).map((item) => item.id);
    utils.bookmarks.list.setData({ groupId }, (prev) =>
      prev
        ? arrayMove(prev, oldIndex, newIndex).map((item, position) => ({
            ...item,
            position,
          }))
        : prev
    );
    reorderBookmarks.mutate(
      { groupId, ids: nextIds },
      {
        onError: () => {
          toast({ variant: "destructive", title: "Could not reorder bookmarks" });
          void utils.bookmarks.list.invalidate({ groupId });
        },
      }
    );
  };

  const remove = async (id: string) => {
    if (!groupId) return;
    utils.bookmarks.list.setData({ groupId }, (prev) =>
      prev?.filter((item) => item.id !== id).map((item, position) => ({ ...item, position }))
    );
    try {
      await removeBookmark.mutateAsync({ id });
    } catch {
      toast({ variant: "destructive", title: "Could not delete bookmark" });
      await utils.bookmarks.list.invalidate({ groupId });
    }
  };

  const openFirstFiltered = () => {
    const first = filtered[0];
    if (!first) return;
    window.open(first.url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className={cn(className, "flex h-full min-h-0 flex-col gap-2")}>
      <div className="flex items-center gap-1">
        <input
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              openFirstFiltered();
            }
          }}
          placeholder="Filter bookmarks…"
          aria-label="Filter bookmarks"
          className="min-w-0 flex-1 rounded border border-border bg-card px-2 py-1 text-xs text-foreground outline-none placeholder:text-muted-foreground focus:border-ring"
        />
        <input
          ref={fileInputRef}
          type="file"
          accept=".html,.htm,text/html"
          aria-label="Import bookmarks HTML"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0] ?? null;
            event.target.value = "";
            void handleFile(file);
          }}
        />
        <button
          type="button"
          aria-label="Import bookmarks"
          title="Import bookmarks HTML"
          disabled={Boolean(importing)}
          onClick={() => fileInputRef.current?.click()}
          className="rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-40"
        >
          {importing ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Upload className="h-3.5 w-3.5" />
          )}
        </button>
        <button
          type="button"
          aria-label="Add bookmark"
          title="Add bookmark"
          onClick={() => (addOpen ? resetForm() : openAdd())}
          className="rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          {addOpen ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
        </button>
      </div>

      {importing ? (
        <p className="text-[10px] text-muted-foreground">
          Importing {importing.done} of {importing.total}…
        </p>
      ) : null}

      {addOpen ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
          className="flex flex-col gap-1.5 rounded-md border border-border bg-muted/30 p-2"
        >
          <input
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="https://example.com"
            aria-label="Bookmark URL"
            type="url"
            required
            className="min-w-0 rounded border border-border bg-card px-2 py-1 text-xs text-foreground outline-none placeholder:text-muted-foreground focus:border-ring"
          />
          <div className="flex items-center gap-1">
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Title (optional)"
              aria-label="Bookmark title"
              maxLength={200}
              className="min-w-0 flex-1 rounded border border-border bg-card px-2 py-1 text-xs text-foreground outline-none placeholder:text-muted-foreground focus:border-ring"
            />
            <button
              type="submit"
              disabled={!url.trim() || pending}
              className="flex items-center gap-1 rounded border border-ring bg-accent px-2 py-1 text-[11px] font-medium text-foreground transition-colors hover:bg-accent/80 disabled:opacity-40"
            >
              {pending ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
              {editingId ? "Save" : "Add"}
            </button>
          </div>
        </form>
      ) : null}

      <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
        {query.isLoading ? (
          <p className="m-auto text-xs text-muted-foreground">Loading…</p>
        ) : items.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
            <p className="text-xs text-muted-foreground">No bookmarks yet.</p>
            <button
              type="button"
              onClick={openAdd}
              className="flex items-center gap-1 rounded border border-dashed border-border px-2 py-1 text-[11px] text-muted-foreground transition-colors hover:border-ring hover:text-foreground"
            >
              <Plus className="h-3 w-3" />
              Add bookmark
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <p className="m-auto px-2 text-center text-xs text-muted-foreground">
            No bookmarks match.
          </p>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext items={filtered.map((item) => item.id)} strategy={rectSortingStrategy}>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-2">
                {filtered.map((bookmark) => (
                  <BookmarkTile
                    key={bookmark.id}
                    bookmark={bookmark}
                    dragDisabled={filter.trim().length > 0}
                    onEdit={() => openEdit(bookmark)}
                    onDelete={() => void remove(bookmark.id)}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </div>
    </div>
  );
};

export default BookmarksWidget;
