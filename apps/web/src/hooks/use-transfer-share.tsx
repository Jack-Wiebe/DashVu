"use client";

import { useMemo, useState } from "react";
import {
  buildPlannerTodoTexts,
  docToText,
  resolveTransferTargets,
  type TransferPayload,
  type TransferTarget,
} from "@dashvu/core";

import { useDashboards } from "@/components/DashboardsProvider";
import { ToastAction } from "@/components/ui/toast";
import { useToast } from "@/hooks/use-toast";
import { trpc } from "@/lib/trpc/client";

export function useTransferShare(
  payload: TransferPayload,
  options: { excludeGroupId?: string | null } = {}
) {
  const { toast } = useToast();
  const { widgets, updateSettings } = useDashboards();
  const utils = trpc.useUtils();
  const [pending, setPending] = useState(false);

  const plannerCreateMany = trpc.planner.createMany.useMutation();
  const plannerRemoveMany = trpc.planner.removeMany.useMutation();
  const notesReceive = trpc.notes.receive.useMutation();
  const notesRemoveSection = trpc.notes.removeSection.useMutation();
  const bookmarksCreate = trpc.bookmarks.create.useMutation();
  const bookmarksRemove = trpc.bookmarks.remove.useMutation();

  const targets = useMemo(
    () =>
      resolveTransferTargets(
        widgets.map((widget) => ({
          id: widget.id,
          kind: widget.kind,
          title: widget.title,
          groupId: widget.groupId,
        })),
        payload.kind,
        { excludeGroupId: options.excludeGroupId }
      ),
    [options.excludeGroupId, payload.kind, widgets]
  );

  const invalidatePlanner = () => utils.planner.list.invalidate();
  const invalidateNotes = async () => {
    await Promise.all([utils.notes.pages.invalidate(), utils.notes.listSections.invalidate()]);
  };
  const invalidateBookmarks = () => utils.bookmarks.list.invalidate();

  const openReceiverInbox = (target: TransferTarget, inboxPageId: string) => {
    const widget = widgets.find((entry) => entry.id === target.widgetId);
    updateSettings(target.widgetId, {
      ...((widget?.settings as Record<string, unknown> | null | undefined) ?? {}),
      activePageId: inboxPageId,
    });
    const element = document.querySelector<HTMLElement>(`[data-widget-id="${target.widgetId}"]`);
    if (element && typeof element.scrollIntoView === "function") {
      element.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  };

  const send = async (target: TransferTarget, payloadOverride?: TransferPayload) => {
    if (pending) return;
    setPending(true);
    const activePayload = payloadOverride ?? payload;
    try {
      let undo: () => Promise<void>;
      let open: (() => void) | null = null;

      if (target.kind === "planner") {
        const texts = buildPlannerTodoTexts(activePayload);
        if (texts.length === 0) return;
        const created = await plannerCreateMany.mutateAsync({
          widgetId: target.widgetId,
          mode: "todos",
          texts,
        });
        await invalidatePlanner();
        const ids = created.map((item) => item.id);
        undo = async () => {
          await plannerRemoveMany.mutateAsync({ ids });
          await invalidatePlanner();
        };
      } else if (target.kind === "notes") {
        const text =
          activePayload.text?.trim() ||
          docToText(activePayload.content) ||
          activePayload.title?.trim() ||
          "";
        if (!text) return;
        const received = await notesReceive.mutateAsync({
          groupId: target.groupId,
          text,
          content: activePayload.content,
          source: activePayload.source,
          url: activePayload.url,
        });
        await invalidateNotes();
        undo = async () => {
          await notesRemoveSection.mutateAsync({ id: received.note.id });
          await invalidateNotes();
        };
        open = () => openReceiverInbox(target, received.inboxPageId);
      } else if (target.kind === "bookmarks") {
        if (!activePayload.url) return;
        const created = await bookmarksCreate.mutateAsync({
          groupId: target.groupId,
          url: activePayload.url,
          ...(activePayload.title ? { title: activePayload.title } : {}),
        });
        await invalidateBookmarks();
        undo = async () => {
          await bookmarksRemove.mutateAsync({ id: created.id });
          await invalidateBookmarks();
        };
      } else {
        return;
      }

      toast({
        title: `Sent to ${target.label}`,
        action: (
          <div className="flex items-center gap-1">
            {open ? (
              <ToastAction
                altText="Open Inbox"
                onClick={() => {
                  open?.();
                }}
              >
                Open
              </ToastAction>
            ) : null}
            <ToastAction
              altText="Undo"
              onClick={() => {
                void undo().catch(() => undefined);
              }}
            >
              Undo
            </ToastAction>
          </div>
        ),
      });
    } catch {
      toast({ variant: "destructive", title: "Could not send" });
    } finally {
      setPending(false);
    }
  };

  return { targets, pending, send };
}
