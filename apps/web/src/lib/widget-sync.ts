interface SyncableWidget {
  id: string;
  groupId?: string;
  title?: string | null;
  settings?: Record<string, unknown> | null;
}

/**
 * Applies the server-resolved instance data returned by `dashboard.saveLayout`
 * to the optimistically-cached widgets. Every field is synced (not only a
 * missing groupId) so switching an instance immediately shows the new
 * instance's name/settings.
 */
export function mergeServerWidgets<T extends SyncableWidget>(
  widgets: T[],
  serverWidgets: readonly SyncableWidget[]
): T[] {
  const resolved = new Map(serverWidgets.map((widget) => [widget.id, widget]));
  return widgets.map((widget) => {
    const server = resolved.get(widget.id);
    if (!server) return widget;
    return {
      ...widget,
      groupId: server.groupId,
      title: server.title,
      settings: server.settings,
    };
  });
}
