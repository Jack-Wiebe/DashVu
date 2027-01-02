const SCROLL_STORAGE_PREFIX = "dashvu:dashboard-scroll:";

export function dashboardScrollKey(dashboardId: string): string {
  return `${SCROLL_STORAGE_PREFIX}${dashboardId}`;
}

function getStorage(): Storage | null {
  try {
    if (typeof window === "undefined") return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readScrollOffset(dashboardId: string): number | null {
  const storage = getStorage();
  if (!storage) return null;

  try {
    const raw = storage.getItem(dashboardScrollKey(dashboardId));
    if (raw === null || raw.trim() === "") return null;
    const value = Number(raw);
    return Number.isFinite(value) && value >= 0 ? value : null;
  } catch {
    return null;
  }
}

export function writeScrollOffset(dashboardId: string, offset: number): void {
  if (!Number.isFinite(offset) || offset < 0) return;
  const storage = getStorage();
  if (!storage) return;

  try {
    storage.setItem(dashboardScrollKey(dashboardId), String(Math.round(offset)));
  } catch {
    return;
  }
}

export function removeScrollOffset(dashboardId: string): void {
  const storage = getStorage();
  if (!storage) return;

  try {
    storage.removeItem(dashboardScrollKey(dashboardId));
  } catch {
    return;
  }
}
