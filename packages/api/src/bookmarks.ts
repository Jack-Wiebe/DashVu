import "server-only";

import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

import {
  bookmarkTitleFromUrl,
  extractBookmarkTitle,
  extractFaviconUrl,
  isBlockedBookmarkHostname,
  isPrivateIp,
  normalizeBookmarkUrl,
} from "@dashvu/core";

import { USER_AGENT } from "./http";

export type BookmarkFetchErrorCode =
  "invalid" | "blocked" | "network" | "http" | "too-large" | "unsupported";

export class BookmarkFetchError extends Error {
  code: BookmarkFetchErrorCode;
  constructor(code: BookmarkFetchErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

interface BookmarkMetadataDeps {
  lookupFn?: typeof lookup;
  fetchFn?: typeof fetch;
  timeoutMs?: number;
  maxBytes?: number;
}

export interface BookmarkIconDeps {
  lookupFn?: typeof lookup;
  fetchFn?: typeof fetch;
  timeoutMs?: number;
  maxBytes?: number;
}

export interface BookmarkIconResult {
  bytes: Uint8Array;
  contentType: string;
}

const DEFAULT_TIMEOUT_MS = 5000;
const DEFAULT_MAX_BYTES = 100 * 1024;
const DEFAULT_MAX_ICON_BYTES = 512 * 1024;
const MAX_REDIRECTS = 3;

function stripBrackets(hostname: string): string {
  return hostname.replace(/^\[|\]$/g, "");
}

async function assertPublicHost(hostname: string, lookupFn: typeof lookup): Promise<void> {
  const host = stripBrackets(hostname);
  if (!host) throw new BookmarkFetchError("invalid", "Invalid URL");
  if (isBlockedBookmarkHostname(host)) {
    throw new BookmarkFetchError("blocked", "URL is not allowed");
  }

  if (isIP(host)) {
    if (isPrivateIp(host)) throw new BookmarkFetchError("blocked", "URL is not allowed");
    return;
  }

  let addresses: Array<{ address: string }>;
  try {
    addresses = await lookupFn(host, { all: true, verbatim: true });
  } catch {
    throw new BookmarkFetchError("network", "Could not resolve host");
  }
  if (!Array.isArray(addresses) || addresses.length === 0) {
    throw new BookmarkFetchError("network", "Could not resolve host");
  }
  if (addresses.some((entry) => isPrivateIp(entry.address))) {
    throw new BookmarkFetchError("blocked", "URL is not allowed");
  }
}

async function readCappedBytes(response: Response, maxBytes: number): Promise<Uint8Array> {
  const reader = response.body?.getReader();
  if (!reader) {
    const buffer = new Uint8Array(await response.arrayBuffer());
    return buffer.length > maxBytes ? buffer.slice(0, maxBytes) : buffer;
  }
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (total < maxBytes) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value || value.length === 0) continue;
    const remaining = maxBytes - total;
    const slice = value.length > remaining ? value.slice(0, remaining) : value;
    chunks.push(slice);
    total += slice.length;
    if (total >= maxBytes) {
      await reader.cancel().catch(() => undefined);
      break;
    }
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.length;
  }
  return merged;
}

async function readCappedText(response: Response, maxBytes: number): Promise<string> {
  const bytes = await readCappedBytes(response, maxBytes);
  return new TextDecoder().decode(bytes);
}

/** Fetches image bytes with SSRF protections and a size/content-type cap. */
export async function fetchBookmarkIcon(
  input: string,
  deps: BookmarkIconDeps = {}
): Promise<BookmarkIconResult> {
  const lookupFn = deps.lookupFn ?? lookup;
  const fetchFn = deps.fetchFn ?? fetch;
  const timeoutMs = deps.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxBytes = deps.maxBytes ?? DEFAULT_MAX_ICON_BYTES;

  let current = normalizeBookmarkUrl(input);
  if (!current) throw new BookmarkFetchError("invalid", "Invalid URL");

  for (let redirects = 0; redirects <= MAX_REDIRECTS; redirects += 1) {
    const parsed = new URL(current);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new BookmarkFetchError("invalid", "Invalid URL");
    }
    await assertPublicHost(parsed.hostname, lookupFn);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let response: Response;
    try {
      response = await fetchFn(current, {
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "user-agent": USER_AGENT,
          accept: "image/avif,image/webp,image/png,image/svg+xml,image/*,*/*;q=0.5",
        },
      });
    } catch {
      throw new BookmarkFetchError("network", "Could not fetch icon");
    } finally {
      clearTimeout(timer);
    }

    if (response.status >= 300 && response.status < 400 && response.headers.get("location")) {
      if (redirects === MAX_REDIRECTS) {
        throw new BookmarkFetchError("http", "Too many redirects");
      }
      const next = normalizeBookmarkUrl(
        new URL(response.headers.get("location")!, current).toString()
      );
      if (!next) throw new BookmarkFetchError("invalid", "Invalid redirect URL");
      current = next;
      continue;
    }

    if (!response.ok) {
      throw new BookmarkFetchError("http", `Icon responded ${response.status}`);
    }

    const rawContentType = (response.headers.get("content-type") ?? "").toLowerCase();
    const allowed =
      rawContentType.startsWith("image/") ||
      rawContentType.includes("application/octet-stream") ||
      rawContentType.includes("application/binary") ||
      rawContentType.includes("binary/octet-stream");
    if (rawContentType && !allowed) {
      throw new BookmarkFetchError("unsupported", "Not an image");
    }

    const contentLength = Number(response.headers.get("content-length") ?? "");
    if (Number.isFinite(contentLength) && contentLength > maxBytes) {
      throw new BookmarkFetchError("too-large", "Icon is too large");
    }

    const bytes = await readCappedBytes(response, maxBytes);
    if (bytes.length === 0) throw new BookmarkFetchError("invalid", "Empty icon");
    const contentType = rawContentType.split(";")[0].trim() || "application/octet-stream";
    return { bytes, contentType };
  }

  throw new BookmarkFetchError("http", "Too many redirects");
}

/**
 * Fetches a public web page's title with SSRF protections: http(s) only,
 * DNS-resolved private/loopback addresses rejected, manual redirect
 * revalidation, timeout, and a response size cap.
 */
export async function fetchBookmarkMetadata(
  input: string,
  deps: BookmarkMetadataDeps = {}
): Promise<{ url: string; title: string; faviconUrl: string | null }> {
  const lookupFn = deps.lookupFn ?? lookup;
  const fetchFn = deps.fetchFn ?? fetch;
  const timeoutMs = deps.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxBytes = deps.maxBytes ?? DEFAULT_MAX_BYTES;

  let current = normalizeBookmarkUrl(input);
  if (!current) throw new BookmarkFetchError("invalid", "Invalid URL");

  for (let redirects = 0; redirects <= MAX_REDIRECTS; redirects += 1) {
    const parsed = new URL(current);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new BookmarkFetchError("invalid", "Invalid URL");
    }
    await assertPublicHost(parsed.hostname, lookupFn);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let response: Response;
    try {
      response = await fetchFn(current, {
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "user-agent": USER_AGENT,
          accept: "text/html,application/xhtml+xml",
        },
      });
    } catch {
      throw new BookmarkFetchError("network", "Could not fetch page");
    } finally {
      clearTimeout(timer);
    }

    if (response.status >= 300 && response.status < 400 && response.headers.get("location")) {
      if (redirects === MAX_REDIRECTS) {
        throw new BookmarkFetchError("http", "Too many redirects");
      }
      const next = normalizeBookmarkUrl(
        new URL(response.headers.get("location")!, current).toString()
      );
      if (!next) throw new BookmarkFetchError("invalid", "Invalid redirect URL");
      current = next;
      continue;
    }

    if (!response.ok) {
      throw new BookmarkFetchError("http", `Page responded ${response.status}`);
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (!/text\/html|application\/xhtml\+xml/i.test(contentType)) {
      return { url: current, title: bookmarkTitleFromUrl(current), faviconUrl: null };
    }

    const html = await readCappedText(response, maxBytes);
    const title = extractBookmarkTitle(html) ?? bookmarkTitleFromUrl(current);
    const faviconUrl = extractFaviconUrl(html, current);
    return { url: current, title, faviconUrl };
  }

  throw new BookmarkFetchError("http", "Too many redirects");
}
