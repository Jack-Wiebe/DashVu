"use client";

import { useEffect, useState } from "react";
import type { inferRouterOutputs } from "@trpc/server";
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
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { AppRouter } from "@dashvu/api";
import { Check, GripVertical, Pencil, Plus, Trash2 } from "lucide-react";

import { useToast } from "@/hooks/use-toast";
import { trpc } from "@/lib/trpc/client";
import { cn } from "@/lib/utils";
import type { WidgetComponentProps } from "@/types/widget";

import { Button } from "../ui/Button";

type PlannerItem = inferRouterOutputs<AppRouter>["planner"]["list"][number];

/** Planner is a todos list; legacy `notes`/`countdown` rows remain in the DB, not queried. */
const MODE = "todos" as const;

interface SortableItemProps {
  item: PlannerItem;
  editing: boolean;
  editDraft: string;
  onEditDraftChange: (value: string) => void;
  onStartEdit: () => void;
  onCommitEdit: () => void;
  onCancelEdit: () => void;
  onToggle: () => void;
  onRemove: () => void;
}

const SortableItem = ({
  item,
  editing,
  editDraft,
  onEditDraftChange,
  onStartEdit,
  onCommitEdit,
  onCancelEdit,
  onToggle,
  onRemove,
}: SortableItemProps) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
  });

  return (
    <li
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : undefined,
        zIndex: isDragging ? 1 : undefined,
      }}
      className="flex items-start gap-2 rounded-md border border-border bg-muted/40 px-2 py-1.5"
    >
      <button
        type="button"
        aria-label="Drag to reorder"
        className="mt-0.5 cursor-grab touch-none text-muted-foreground transition-colors hover:text-foreground active:cursor-grabbing"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="h-4 w-4" />
      </button>

      <button
        type="button"
        aria-label={item.checked ? "Mark incomplete" : "Mark complete"}
        onClick={onToggle}
        className={cn(
          "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors",
          item.checked
            ? "border-emerald-500 bg-emerald-500 text-zinc-900"
            : "border-muted-foreground hover:border-foreground"
        )}
      >
        {item.checked ? <Check className="h-3 w-3" /> : null}
      </button>

      <div className="min-w-0 flex-1">
        {editing ? (
          <input
            autoFocus
            value={editDraft}
            onChange={(event) => onEditDraftChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") onCommitEdit();
              if (event.key === "Escape") onCancelEdit();
            }}
            onBlur={onCommitEdit}
            className="w-full rounded bg-muted px-1.5 py-0.5 text-sm text-foreground outline-none"
          />
        ) : (
          <p
            className={cn(
              "break-words text-sm text-foreground",
              item.checked && "text-muted-foreground line-through"
            )}
          >
            {item.text}
          </p>
        )}
      </div>

      {!editing ? (
        <button
          type="button"
          aria-label="Edit"
          onClick={onStartEdit}
          className="rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
      ) : null}

      <button
        type="button"
        aria-label="Delete"
        onClick={onRemove}
        className="rounded p-1 text-muted-foreground transition-colors hover:bg-red-600/20 hover:text-red-400"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </li>
  );
};

const PlannerWidget = ({ widgetId, className }: WidgetComponentProps) => {
  const { toast } = useToast();
  const utils = trpc.useUtils();

  const listInput = { widgetId, mode: MODE };

  const query = trpc.planner.list.useQuery(listInput);
  const items = query.data ?? [];

  const [draft, setDraft] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");

  const invalidate = () => utils.planner.list.invalidate();

  const onMutationError = (title: string) => {
    invalidate();
    toast({ variant: "destructive", title });
  };

  const create = trpc.planner.create.useMutation({
    onMutate: ({ text }) => {
      const optimistic: PlannerItem = {
        id: `temp-${crypto.randomUUID()}`,
        mode: MODE,
        position: items.length,
        text,
        checked: false,
        date: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      utils.planner.list.setData(listInput, (prev) => [...(prev ?? []), optimistic]);
    },
    onError: () => onMutationError("Could not add item"),
    onSettled: () => invalidate(),
  });

  const update = trpc.planner.update.useMutation({
    onMutate: ({ id, ...patch }) => {
      utils.planner.list.setData(listInput, (prev) =>
        (prev ?? []).map((item) => (item.id === id ? { ...item, ...patch } : item))
      );
    },
    onError: () => onMutationError("Could not save item"),
  });

  const remove = trpc.planner.remove.useMutation({
    onMutate: ({ id }) => {
      utils.planner.list.setData(listInput, (prev) =>
        (prev ?? []).filter((item) => item.id !== id)
      );
    },
    onError: () => onMutationError("Could not delete item"),
  });

  const removeChecked = trpc.planner.removeChecked.useMutation({
    onMutate: () => {
      utils.planner.list.setData(listInput, (prev) => (prev ?? []).filter((item) => !item.checked));
    },
    onError: () => onMutationError("Could not clear completed"),
    onSettled: () => invalidate(),
  });

  const reorder = trpc.planner.reorder.useMutation({
    onMutate: ({ ids }) => {
      utils.planner.list.setData(listInput, (prev) => {
        if (!prev) return prev;
        const byId = new Map(prev.map((item) => [item.id, item]));
        return ids.map((id) => byId.get(id)).filter((item): item is PlannerItem => Boolean(item));
      });
    },
    onError: () => onMutationError("Could not reorder items"),
  });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const submit = () => {
    const text = draft.trim();
    if (!text) return;
    create.mutate({ widgetId, mode: MODE, text });
    setDraft("");
  };

  const commitEdit = () => {
    const text = editDraft.trim();
    if (editingId && text) update.mutate({ id: editingId, text });
    setEditingId(null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = items.findIndex((item) => item.id === active.id);
    const newIndex = items.findIndex((item) => item.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const next = arrayMove(items, oldIndex, newIndex);
    utils.planner.list.setData(listInput, next);
    reorder.mutate({ widgetId, mode: MODE, ids: next.map((item) => item.id) });
  };

  const checkedCount = items.filter((item) => item.checked).length;

  return (
    <div className={cn(className, "flex h-full flex-col gap-2")}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
        className="flex items-center gap-1.5"
      >
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Add a task…"
          className="min-w-0 flex-1 rounded-md border border-border bg-muted/60 px-2 py-1.5 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-ring"
        />
        <Button type="submit" size="xs" variant="ghost" aria-label="Add" disabled={!draft.trim()}>
          <Plus className="h-4 w-4" />
        </Button>
      </form>

      {items.length === 0 ? (
        <p className="m-auto px-2 text-center text-sm text-muted-foreground">
          {query.isLoading ? "Loading..." : "Nothing here yet. Add your first task above."}
        </p>
      ) : mounted ? (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext
            items={items.map((item) => item.id)}
            strategy={verticalListSortingStrategy}
          >
            <ul className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto pr-1">
              {items.map((item) => (
                <SortableItem
                  key={item.id}
                  item={item}
                  editing={editingId === item.id}
                  editDraft={editDraft}
                  onEditDraftChange={setEditDraft}
                  onStartEdit={() => {
                    setEditingId(item.id);
                    setEditDraft(item.text);
                  }}
                  onCommitEdit={commitEdit}
                  onCancelEdit={() => setEditingId(null)}
                  onToggle={() => update.mutate({ id: item.id, checked: !item.checked })}
                  onRemove={() => remove.mutate({ id: item.id })}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      ) : (
        <ul className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto pr-1">
          {items.map((item) => (
            <SortableItem
              key={item.id}
              item={item}
              editing={editingId === item.id}
              editDraft={editDraft}
              onEditDraftChange={setEditDraft}
              onStartEdit={() => {
                setEditingId(item.id);
                setEditDraft(item.text);
              }}
              onCommitEdit={commitEdit}
              onCancelEdit={() => setEditingId(null)}
              onToggle={() => update.mutate({ id: item.id, checked: !item.checked })}
              onRemove={() => remove.mutate({ id: item.id })}
            />
          ))}
        </ul>
      )}

      {checkedCount > 0 ? (
        <button
          type="button"
          onClick={() => removeChecked.mutate({ widgetId, mode: MODE })}
          className="self-start text-xs text-muted-foreground transition-colors hover:text-foreground/80"
        >
          Clear completed ({checkedCount})
        </button>
      ) : null}
    </div>
  );
};

export default PlannerWidget;
