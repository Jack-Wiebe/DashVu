"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragMoveEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  horizontalListSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Inbox, MoreVertical, Plus } from "lucide-react";
import { buildNoteTabPayload, type NoteDoc, type TransferTarget } from "@dashvu/core";

import { useOnClickOutside } from "@/hooks/use-on-click-outside";
import { useTransferShare } from "@/hooks/use-transfer-share";
import { useToast } from "@/hooks/use-toast";
import { trpc } from "@/lib/trpc/client";
import { cn, menuSurfaceClass } from "@/lib/utils";
import type { WidgetComponentProps } from "@/types/widget";

import SectionEditor from "./SectionEditor";

interface PageData {
  id: string;
  name: string;
  position: number;
  isInbox: boolean;
  createdAt: string;
  updatedAt: string;
}

interface SectionRow {
  id: string;
  pageId: string;
  position: number;
  content: Record<string, unknown>;
  text: string;
  source: string | null;
  url: string | null;
  createdAt: string;
  updatedAt: string;
}

interface SectionDragState {
  section: SectionRow;
  sourcePageId: string;
  pageId: string;
  sections: SectionRow[];
}

const tabButtonClass = (active: boolean) =>
  cn(
    "flex items-center gap-1 whitespace-nowrap rounded px-2 py-1 text-xs transition-colors",
    active
      ? "bg-muted text-foreground"
      : "text-muted-foreground hover:bg-accent hover:text-foreground"
  );

const menuItemClass =
  "flex w-full items-center rounded-sm px-2 py-1.5 text-left text-xs text-foreground transition-colors hover:bg-accent";

function NoteTab({
  page,
  active,
  renaming,
  onSelect,
  onRenameStart,
  onRenameDone,
  onRenameCancel,
  onDelete,
  shareTargets,
  onShare,
  registerTabRef,
}: {
  page: PageData;
  active: boolean;
  renaming: boolean;
  onSelect: () => void;
  onRenameStart: () => void;
  onRenameDone: (name: string) => void;
  onRenameCancel: () => void;
  onDelete: () => void;
  shareTargets: TransferTarget[];
  onShare: (target: TransferTarget) => void;
  registerTabRef: (pageId: string, node: HTMLElement | null) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: page.id,
  });
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [shareListOpen, setShareListOpen] = useState(false);

  useOnClickOutside(containerRef, () => {
    setMenuOpen(false);
    setShareListOpen(false);
  });

  useEffect(() => {
    if (renaming) inputRef.current?.select();
  }, [renaming]);

  useEffect(() => {
    if (!menuOpen) setShareListOpen(false);
  }, [menuOpen]);

  const style = {
    transform: transform ? `translate3d(${transform.x}px, 0, 0)` : undefined,
    transition,
    opacity: isDragging ? 0.5 : undefined,
    zIndex: isDragging ? 1 : undefined,
  };

  if (renaming) {
    return (
      <div ref={setNodeRef} style={style} className="flex items-center">
        <input
          ref={inputRef}
          defaultValue={page.name}
          maxLength={80}
          aria-label="Page name"
          onBlur={(event) => onRenameDone(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
            else if (event.key === "Escape") onRenameCancel();
          }}
          className="w-24 rounded border border-input bg-muted px-2 py-1 text-xs text-foreground outline-none focus:border-ring"
        />
      </div>
    );
  }

  return (
    <div
      ref={(node) => {
        containerRef.current = node;
        registerTabRef(page.id, node);
      }}
      className="relative flex items-center"
    >
      <div ref={setNodeRef} style={style} className="flex items-center">
        <button
          type="button"
          onClick={onSelect}
          onDoubleClick={onRenameStart}
          className={cn(tabButtonClass(active), "touch-none active:cursor-grabbing")}
          {...attributes}
          {...listeners}
        >
          {page.name}
        </button>
        <button
          type="button"
          aria-label={`Options for ${page.name}`}
          title={`Options for ${page.name}`}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={(event) => {
            event.stopPropagation();
            setMenuOpen((open) => !open);
          }}
          className="rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <MoreVertical className="h-3 w-3" />
        </button>
      </div>

      {menuOpen ? (
        <div
          role="menu"
          aria-label={`Options for ${page.name}`}
          className={cn("absolute right-0 top-full z-30 mt-1 w-40 p-1", menuSurfaceClass)}
        >
          {shareListOpen ? (
            <>
              <p className="px-2 py-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                Share tab to…
              </p>
              {shareTargets.map((target) => (
                <button
                  key={target.groupId}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    setShareListOpen(false);
                    onShare(target);
                  }}
                  className={menuItemClass}
                >
                  {target.label}
                </button>
              ))}
              <button
                type="button"
                role="menuitem"
                onClick={() => setShareListOpen(false)}
                className="flex w-full items-center rounded-sm px-2 py-1 text-left text-[11px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                Back
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onRenameStart();
                }}
                className={menuItemClass}
              >
                Rename
              </button>
              <button
                type="button"
                role="menuitem"
                aria-disabled={shareTargets.length === 0}
                title={
                  shareTargets.length === 0 ? "Add another Notes widget to share to" : undefined
                }
                onClick={() => {
                  if (shareTargets.length === 0) return;
                  setShareListOpen(true);
                }}
                className={cn(
                  menuItemClass,
                  shareTargets.length === 0 && "cursor-not-allowed opacity-50 hover:bg-transparent"
                )}
              >
                Share tab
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
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}

const NotesWidget: React.FC<WidgetComponentProps> = ({
  className,
  groupId,
  settings,
  onSettingsChange,
}) => {
  const { toast } = useToast();
  const utils = trpc.useUtils();
  const groupScope = groupId ?? "";
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [autoFocusSectionId, setAutoFocusSectionId] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [dragState, setDragState] = useState<SectionDragState | null>(null);
  const dragStateRef = useRef<SectionDragState | null>(null);
  const tabRefs = useRef(new Map<string, HTMLElement>());

  useEffect(() => setMounted(true), []);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const pagesQuery = trpc.notes.pages.useQuery(
    { groupId: groupScope },
    { enabled: Boolean(groupId) }
  );
  const pages = useMemo<PageData[]>(() => pagesQuery.data ?? [], [pagesQuery.data]);
  const normalPages = useMemo(() => pages.filter((page) => !page.isInbox), [pages]);
  const inboxPage = useMemo(() => pages.find((page) => page.isInbox) ?? null, [pages]);
  const storedActivePageId =
    typeof settings?.activePageId === "string" ? settings.activePageId : null;
  const activePage = useMemo(
    () =>
      pages.find((page) => page.id === storedActivePageId) ?? normalPages[0] ?? inboxPage ?? null,
    [inboxPage, normalPages, pages, storedActivePageId]
  );
  const activePageId = activePage?.id ?? null;

  const sectionsQuery = trpc.notes.listSections.useQuery(
    { pageId: activePageId ?? "" },
    { enabled: Boolean(activePageId) }
  );
  const sections = useMemo(
    () => (activePageId ? ((sectionsQuery.data ?? []) as SectionRow[]) : []),
    [activePageId, sectionsQuery.data]
  );

  const setActivePage = (id: string) => {
    onSettingsChange?.({ ...(settings ?? {}), activePageId: id });
  };

  const createPage = trpc.notes.createPage.useMutation();
  const renamePage = trpc.notes.renamePage.useMutation();
  const removePage = trpc.notes.removePage.useMutation();
  const reorderPages = trpc.notes.reorderPages.useMutation();
  const createSection = trpc.notes.createSection.useMutation();
  const moveSection = trpc.notes.moveSection.useMutation();
  const updateSection = trpc.notes.updateSection.useMutation({
    onSuccess: (updated) => {
      utils.notes.listSections.setData({ pageId: updated.pageId }, (prev) =>
        prev ? prev.map((section) => (section.id === updated.id ? updated : section)) : prev
      );
    },
    onError: () => {
      toast({ variant: "destructive", title: "Could not save note" });
      void utils.notes.listSections.invalidate();
    },
  });
  const removeSection = trpc.notes.removeSection.useMutation({
    onError: () => {
      toast({ variant: "destructive", title: "Could not delete section" });
      void utils.notes.listSections.invalidate();
    },
  });
  const reorderSections = trpc.notes.reorderSections.useMutation();

  const tabPayload = useMemo(
    () =>
      buildNoteTabPayload({
        pageName: activePage?.name,
        docs: sections.map((section) => section.content as unknown as NoteDoc),
        texts: sections.map((section) => section.text),
      }),
    [activePage?.name, sections]
  );
  const tabShare = useTransferShare(tabPayload, { excludeGroupId: groupId });
  const tabNotesTargets = tabShare.targets.filter((target) => target.kind === "notes");

  const registerTabRef = useCallback((pageId: string, node: HTMLElement | null) => {
    if (node) tabRefs.current.set(pageId, node);
    else tabRefs.current.delete(pageId);
  }, []);

  const displaySections =
    dragState && dragState.pageId === activePageId ? dragState.sections : sections;

  useEffect(() => {
    const current = dragStateRef.current;
    if (!current || current.pageId !== activePageId) return;
    const queryRows = ((sectionsQuery.data ?? []) as SectionRow[]).filter(
      (section) => section.pageId === activePageId
    );
    if (queryRows.length === 0) return;
    const dragged = current.sections.find((section) => section.id === current.section.id);
    if (!dragged) return;
    const existingIds = new Set(current.sections.map((section) => section.id));
    const missing = queryRows.filter(
      (section) => section.id !== dragged.id && !existingIds.has(section.id)
    );
    if (missing.length === 0) return;
    const nextSections =
      current.sections.length === 1
        ? [...queryRows.map((section) => ({ ...section, pageId: activePageId })), dragged]
        : [
            ...current.sections,
            ...missing.map((section) => ({ ...section, pageId: activePageId })),
          ];
    const next = { ...current, sections: nextSections };
    dragStateRef.current = next;
    setDragState(next);
  }, [activePageId, sectionsQuery.data]);

  const switchDragToPage = (targetPageId: string) => {
    const current = dragStateRef.current;
    if (!current || current.pageId === targetPageId) return;
    const targetPage = pages.find((page) => page.id === targetPageId);
    if (!targetPage) return;
    const cached = utils.notes.listSections.getData({ pageId: targetPageId }) as
      SectionRow[] | undefined;
    const existing = (cached ?? [])
      .filter((section) => section.id !== current.section.id)
      .map((section) => ({ ...section, pageId: targetPageId }));
    const moved = { ...current.section, pageId: targetPageId };
    const next: SectionDragState = {
      section: moved,
      sourcePageId: current.sourcePageId,
      pageId: targetPageId,
      sections: [...existing, moved],
    };
    dragStateRef.current = next;
    setDragState(next);
    setActivePage(targetPageId);
  };
  const switchDragToPageRef = useRef(switchDragToPage);
  switchDragToPageRef.current = switchDragToPage;

  const handleSectionDragStart = (event: DragStartEvent) => {
    if (!activePageId) return;
    const id = String(event.active.id);
    const source = sections.find((section) => section.id === id);
    if (!source) return;
    const next: SectionDragState = {
      section: source,
      sourcePageId: activePageId,
      pageId: activePageId,
      sections: sections.map((section) => ({ ...section })),
    };
    dragStateRef.current = next;
    setDragState(next);
  };

  const handleSectionDragMove = (event: DragMoveEvent) => {
    const current = dragStateRef.current;
    if (!current) return;
    const activator = event.activatorEvent as MouseEvent | PointerEvent | TouchEvent;
    let x = 0;
    let y = 0;
    if ("clientX" in activator) {
      x = activator.clientX + event.delta.x;
      y = activator.clientY + event.delta.y;
    } else {
      const touch = activator.touches?.[0] ?? activator.changedTouches?.[0];
      if (!touch) return;
      x = touch.clientX + event.delta.x;
      y = touch.clientY + event.delta.y;
    }
    let hovered: string | null = null;
    tabRefs.current.forEach((element, pageId) => {
      if (hovered) return;
      const rect = element.getBoundingClientRect();
      if (
        rect.width > 0 &&
        rect.height > 0 &&
        x >= rect.left &&
        x <= rect.right &&
        y >= rect.top &&
        y <= rect.bottom
      ) {
        hovered = pageId;
      }
    });
    if (hovered && hovered !== current.pageId) {
      switchDragToPageRef.current(hovered);
    }
  };

  const handleSectionDragOver = (event: DragOverEvent) => {
    const current = dragStateRef.current;
    if (!current) return;
    const activeId = String(event.active.id);
    const overId = event.over ? String(event.over.id) : null;
    if (!overId || activeId === overId) return;
    const oldIndex = current.sections.findIndex((section) => section.id === activeId);
    const newIndex = current.sections.findIndex((section) => section.id === overId);
    if (oldIndex < 0 || newIndex < 0 || oldIndex === newIndex) return;
    const nextSections = arrayMove(current.sections, oldIndex, newIndex).map((section, index) => ({
      ...section,
      position: index,
    }));
    const next = { ...current, sections: nextSections };
    dragStateRef.current = next;
    setDragState(next);
  };

  const handleSectionDragEnd = async () => {
    const current = dragStateRef.current;
    if (!current) return;
    dragStateRef.current = null;
    const finalSections = current.sections;
    const index = finalSections.findIndex((section) => section.id === current.section.id);
    if (index < 0) {
      setDragState(null);
      return;
    }
    const targetPageId = current.pageId;

    try {
      if (targetPageId !== current.sourcePageId) {
        utils.notes.listSections.setData({ pageId: current.sourcePageId }, (prev) =>
          prev
            ? prev
                .filter((section) => section.id !== current.section.id)
                .map((section, position) => ({ ...section, position }))
            : prev
        );
        const result = await moveSection.mutateAsync({
          id: current.section.id,
          pageId: targetPageId,
          position: index,
        });
        await utils.notes.listSections.invalidate();
        utils.notes.listSections.setData({ pageId: targetPageId }, (prev) => {
          const rows = ((prev ?? finalSections) as SectionRow[]).filter(
            (section) => section.id !== result.note.id
          );
          const byId = new Map(rows.map((section) => [section.id, section]));
          for (const section of finalSections) {
            if (!byId.has(section.id) && section.id !== result.note.id) {
              byId.set(section.id, section);
            }
          }
          const moved = result.note as SectionRow;
          const orderedIds = finalSections.map((section) =>
            section.id === moved.id ? moved.id : section.id
          );
          const ordered = orderedIds
            .map((id) => (id === moved.id ? moved : byId.get(id)))
            .filter((section): section is SectionRow => Boolean(section));
          return ordered.map((section, position) => ({ ...section, position }));
        });
        setActivePage(targetPageId);
      } else {
        const nextRows = finalSections.map((section, position) => ({
          ...section,
          position,
        }));
        utils.notes.listSections.setData({ pageId: targetPageId }, nextRows);
        await reorderSections.mutateAsync({
          pageId: targetPageId,
          ids: nextRows.map((section) => section.id),
        });
      }
    } catch {
      toast({ variant: "destructive", title: "Could not move section" });
      if (current.pageId !== current.sourcePageId) setActivePage(current.sourcePageId);
      void utils.notes.listSections.invalidate();
    } finally {
      dragStateRef.current = null;
      setDragState(null);
    }
  };

  const handleSectionDragCancel = () => {
    const current = dragStateRef.current;
    dragStateRef.current = null;
    setDragState(null);
    if (current && current.pageId !== current.sourcePageId) {
      setActivePage(current.sourcePageId);
    }
  };

  const handleAddPage = async () => {
    if (!groupId) return;
    try {
      const page = await createPage.mutateAsync({ groupId });
      await utils.notes.pages.invalidate();
      setActivePage(page.id);
    } catch {
      toast({ variant: "destructive", title: "Could not add page" });
    }
  };

  const handleRenamePage = async (id: string, name: string) => {
    setRenamingId(null);
    const trimmed = name.trim();
    if (!trimmed) return;
    const current = pages.find((page) => page.id === id);
    if (current && current.name === trimmed) return;
    try {
      await renamePage.mutateAsync({ id, name: trimmed });
      await utils.notes.pages.invalidate();
    } catch {
      toast({ variant: "destructive", title: "Could not rename page" });
    }
  };

  const handleDeletePage = async (id: string) => {
    if (!groupId) return;
    try {
      await removePage.mutateAsync({ id });
      const nextPages = await utils.notes.pages.fetch({ groupId });
      if (nextPages) utils.notes.pages.setData({ groupId }, nextPages);
      if (activePageId === id) {
        const fallback =
          nextPages?.find((page) => !page.isInbox) ??
          nextPages?.find((page) => page.isInbox) ??
          null;
        if (fallback) setActivePage(fallback.id);
      }
    } catch {
      toast({ variant: "destructive", title: "Could not delete page" });
      void utils.notes.pages.invalidate();
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    if (!groupId) return;
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = normalPages.findIndex((page) => page.id === active.id);
    const to = normalPages.findIndex((page) => page.id === over.id);
    if (from === -1 || to === -1) return;
    const next = arrayMove(normalPages, from, to).map((page, index) => ({
      ...page,
      position: index,
    }));
    utils.notes.pages.setData({ groupId }, (prev) =>
      prev ? [...next, ...prev.filter((page) => page.isInbox)] : prev
    );
    reorderPages.mutate(
      { groupId, ids: next.map((page) => page.id) },
      {
        onError: () => {
          void utils.notes.pages.invalidate();
        },
      }
    );
  };

  const handleAddSection = async () => {
    if (!groupId || !activePageId) return;
    try {
      const created = await createSection.mutateAsync({ groupId, pageId: activePageId });
      utils.notes.listSections.setData({ pageId: activePageId }, (prev) => [
        ...(prev ?? []),
        created,
      ]);
      setAutoFocusSectionId(created.id);
    } catch {
      toast({ variant: "destructive", title: "Could not add section" });
    }
  };

  const handleSaveSection = (id: string, payload: { content: NoteDoc; text: string }) => {
    updateSection.mutate({ id, content: payload.content, text: payload.text });
  };

  const handleRemoveSection = (id: string) => {
    removeSection.mutate(
      { id },
      {
        onSuccess: () => {
          utils.notes.listSections.setData({ pageId: activePageId ?? "" }, (prev) =>
            prev?.filter((section) => section.id !== id)
          );
          if (autoFocusSectionId === id) setAutoFocusSectionId(null);
        },
      }
    );
  };

  const handleMoveSection = (id: string, direction: -1 | 1) => {
    if (!activePageId) return;
    const index = sections.findIndex((section) => section.id === id);
    const target = index + direction;
    if (index === -1 || target < 0 || target >= sections.length) return;
    const next = arrayMove(sections, index, target).map((section, position) => ({
      ...section,
      position,
    }));
    utils.notes.listSections.setData({ pageId: activePageId }, next);
    reorderSections.mutate(
      { pageId: activePageId, ids: next.map((section) => section.id) },
      {
        onError: () => {
          void utils.notes.listSections.invalidate();
        },
      }
    );
  };

  const handleShareTab = async (page: PageData, target: TransferTarget) => {
    if (!groupId) return;
    try {
      const pageSections =
        page.id === activePageId
          ? sections
          : (((await utils.notes.listSections.fetch({ pageId: page.id })) ?? []) as SectionRow[]);
      const payload = buildNoteTabPayload({
        pageName: page.name,
        docs: pageSections.map((section) => section.content as unknown as NoteDoc),
        texts: pageSections.map((section) => section.text),
      });
      await tabShare.send(target, payload);
    } catch {
      toast({ variant: "destructive", title: "Could not share tab" });
    }
  };

  if (!groupId) {
    return (
      <p className={cn(className, "m-auto text-center text-sm text-muted-foreground")}>Loading…</p>
    );
  }

  const renderTabs = () =>
    normalPages.map((page) => (
      <NoteTab
        key={page.id}
        page={page}
        active={page.id === activePageId}
        renaming={renamingId === page.id}
        onSelect={() => setActivePage(page.id)}
        onRenameStart={() => setRenamingId(page.id)}
        onRenameDone={(name) => void handleRenamePage(page.id, name)}
        onRenameCancel={() => setRenamingId(null)}
        onDelete={() => void handleDeletePage(page.id)}
        shareTargets={tabNotesTargets}
        onShare={(target) => void handleShareTab(page, target)}
        registerTabRef={registerTabRef}
      />
    ));

  return (
    <div className={cn(className, "flex h-full min-h-0 flex-col gap-2")}>
      <div className="flex items-start gap-1 border-b border-border pb-1">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1">
          {mounted ? (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={normalPages.map((page) => page.id)}
                strategy={horizontalListSortingStrategy}
              >
                <div className="flex flex-wrap items-center gap-1">{renderTabs()}</div>
              </SortableContext>
            </DndContext>
          ) : (
            <div className="flex flex-wrap items-center gap-1">{renderTabs()}</div>
          )}

          {inboxPage ? (
            <button
              ref={(node) => registerTabRef(inboxPage.id, node)}
              type="button"
              onClick={() => setActivePage(inboxPage.id)}
              className={tabButtonClass(inboxPage.id === activePageId)}
            >
              <Inbox className="h-3 w-3" />
              Inbox
            </button>
          ) : null}
        </div>

        <button
          type="button"
          aria-label="Add page"
          title="Add page"
          onClick={() => void handleAddPage()}
          className="rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto pr-1">
        {!activePage ? (
          <p className="m-auto text-center text-sm text-muted-foreground">
            {pagesQuery.isLoading ? "Loading…" : "No pages yet."}
          </p>
        ) : sectionsQuery.isLoading && !sectionsQuery.data ? (
          <p className="m-auto text-center text-sm text-muted-foreground">Loading…</p>
        ) : (
          <>
            {displaySections.length === 0 ? (
              <p className="px-2 py-2 text-xs text-muted-foreground">
                No sections yet. Add a section below to start writing.
              </p>
            ) : null}
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragStart={handleSectionDragStart}
              onDragMove={handleSectionDragMove}
              onDragOver={handleSectionDragOver}
              onDragEnd={() => void handleSectionDragEnd()}
              onDragCancel={handleSectionDragCancel}
            >
              <SortableContext
                items={displaySections.map((section) => section.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="flex flex-col gap-1">
                  {displaySections.map((section, index) => (
                    <SectionEditor
                      key={section.id}
                      section={section}
                      pageName={activePage.name}
                      groupId={groupId}
                      autoFocus={autoFocusSectionId === section.id}
                      canMoveUp={index > 0}
                      canMoveDown={index < displaySections.length - 1}
                      onSave={handleSaveSection}
                      onRemove={handleRemoveSection}
                      onMoveUp={(id) => handleMoveSection(id, -1)}
                      onMoveDown={(id) => handleMoveSection(id, 1)}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
            <button
              type="button"
              onClick={() => void handleAddSection()}
              className="flex items-center justify-center gap-1 rounded-md border border-dashed border-border px-2 py-1.5 text-xs text-muted-foreground transition-colors hover:border-ring hover:text-foreground"
            >
              <Plus className="h-3.5 w-3.5" />
              Add section
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default NotesWidget;
