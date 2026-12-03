interface QueueEntry {
  save: () => Promise<void>;
  settle: Array<{ resolve: () => void; reject: (reason: unknown) => void }>;
}

/**
 * Serializes layout saves: one `saveLayout` request is in flight at a time, and a
 * save enqueued while another is running replaces (coalesces with) any queued save
 * for the same dashboard — the latest snapshot wins, so a burst of resizes collapses
 * into one request. Entries drain in enqueue order across dashboards. Each
 * `enqueue` promise resolves only once a save carrying its change has landed; if a
 * save fails, the whole queue is dropped and every pending promise rejects (the
 * caller's `onError` reverts optimistic state, so replaying dropped saves would be
 * zombie writes).
 */
export interface SaveQueue {
  enqueue(dashboardId: string, save: () => Promise<void>): Promise<void>;
}

export function createSaveQueue(): SaveQueue {
  const queue = new Map<string, QueueEntry>();
  let draining = false;

  const drain = async (): Promise<void> => {
    if (draining) return;
    draining = true;
    try {
      while (queue.size > 0) {
        const next = queue.entries().next();
        if (next.done) break;
        const [dashboardId, entry] = next.value;
        queue.delete(dashboardId);
        try {
          await entry.save();
          entry.settle.forEach((deferred) => deferred.resolve());
        } catch (error) {
          const dropped = [...queue.values()];
          queue.clear();
          entry.settle.forEach((deferred) => deferred.reject(error));
          dropped.forEach((queued) => queued.settle.forEach((deferred) => deferred.reject(error)));
          return;
        }
      }
    } finally {
      draining = false;
    }
  };

  return {
    enqueue(dashboardId, save) {
      const queued = queue.get(dashboardId);
      let entry: QueueEntry;
      if (queued) {
        queued.save = save;
        entry = queued;
      } else {
        entry = { save, settle: [] };
        queue.set(dashboardId, entry);
      }
      const promise = new Promise<void>((resolve, reject) => {
        entry.settle.push({
          resolve: () => resolve(),
          reject: (reason) => reject(reason),
        });
      });
      void drain();
      return promise;
    },
  };
}
