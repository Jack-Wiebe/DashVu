import "server-only";

import { and, eq } from "drizzle-orm";

import { faviconUrlFor } from "@dashvu/core";
import { bookmarks, db, widgetGroups } from "@dashvu/db";

import { fetchBookmarkIcon, fetchBookmarkMetadata, type BookmarkIconResult } from "./bookmarks";

const POSITIVE_TTL_MS = 24 * 60 * 60 * 1000;
const NEGATIVE_TTL_MS = 30 * 60 * 1000;
const MAX_CACHE_ENTRIES = 400;

interface CacheEntry {
  result: BookmarkIconResult | null;
  expiresAt: number;
}

const iconCache = new Map<string, CacheEntry>();

function readCache(key: string): CacheEntry | null {
  const entry = iconCache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    iconCache.delete(key);
    return null;
  }
  return entry;
}

function writeCache(key: string, result: BookmarkIconResult | null) {
  if (iconCache.size >= MAX_CACHE_ENTRIES) {
    const oldest = iconCache.keys().next().value;
    if (oldest !== undefined) iconCache.delete(oldest);
  }
  iconCache.set(key, {
    result,
    expiresAt: Date.now() + (result ? POSITIVE_TTL_MS : NEGATIVE_TTL_MS),
  });
}

/**
 * Resolves and fetches a bookmark's favicon server-side for the authenticated
 * owner, with SSRF-safe fetches, redirect handling, lazy icon discovery, and an
 * in-memory response cache. Returns null when the bookmark is not owned or no
 * usable icon can be fetched.
 */
export async function getBookmarkIconForUser(
  userId: string,
  bookmarkId: string
): Promise<BookmarkIconResult | null> {
  const [row] = await db
    .select({ bookmark: bookmarks })
    .from(bookmarks)
    .innerJoin(widgetGroups, eq(bookmarks.groupId, widgetGroups.id))
    .where(
      and(
        eq(bookmarks.id, bookmarkId),
        eq(widgetGroups.userId, userId),
        eq(widgetGroups.kind, "bookmarks")
      )
    )
    .limit(1);

  if (!row) return null;
  const bookmark = row.bookmark;
  const cacheKey = `${bookmark.id}:${bookmark.url}:${bookmark.faviconUrl ?? ""}`;
  const cached = readCache(cacheKey);
  if (cached) return cached.result;

  const tried = new Set<string>();
  const tryFetch = async (
    candidate: string | null | undefined
  ): Promise<BookmarkIconResult | null> => {
    if (!candidate || tried.has(candidate)) return null;
    tried.add(candidate);
    try {
      return await fetchBookmarkIcon(candidate);
    } catch {
      return null;
    }
  };

  let result = await tryFetch(bookmark.faviconUrl);
  if (!result) {
    result = await tryFetch(faviconUrlFor(bookmark.url));
  }

  if (!result) {
    try {
      const metadata = await fetchBookmarkMetadata(bookmark.url);
      if (metadata.faviconUrl) {
        result = await tryFetch(metadata.faviconUrl);
        if (metadata.faviconUrl !== bookmark.faviconUrl) {
          try {
            await db
              .update(bookmarks)
              .set({ faviconUrl: metadata.faviconUrl })
              .where(eq(bookmarks.id, bookmark.id));
          } catch {
            // Icon delivery still succeeds even if persisting fails.
          }
        }
      }
    } catch {
      // Fall through to the negative cache.
    }
  }

  writeCache(cacheKey, result);
  return result;
}
