/** Pure bookmark URL/IP/HTML helpers shared by the router, widget and tests. */

interface UrlLike {
  protocol: string;
  username: string;
  password: string;
  hostname: string;
  pathname: string;
  hash: string;
  origin: string;
  toString(): string;
}

type UrlCtor = new (input: string, base?: string) => UrlLike;

function urlCtor(): UrlCtor {
  return (globalThis as unknown as { URL: UrlCtor }).URL;
}

export function normalizeBookmarkUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  try {
    const Ctor = urlCtor();
    const url = new Ctor(trimmed);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (url.username || url.password) return null;
    url.hash = "";
    url.protocol = url.protocol.toLowerCase();
    url.hostname = url.hostname.toLowerCase();
    if (url.pathname === "/") url.pathname = "";
    return url.toString();
  } catch {
    return null;
  }
}

export function bookmarkTitleFromUrl(input: string): string {
  try {
    const Ctor = urlCtor();
    const host = new Ctor(input).hostname.replace(/^www\./i, "");
    return host.slice(0, 200) || "Bookmark";
  } catch {
    return "Bookmark";
  }
}

export function faviconUrlFor(input: string): string {
  try {
    const Ctor = urlCtor();
    const url = new Ctor(input);
    return new Ctor("/favicon.ico", url.origin).toString();
  } catch {
    return "";
  }
}

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split(".");
  if (parts.length !== 4) return false;
  const numbers = parts.map((part) => Number(part));
  if (numbers.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return false;
  const [a, b] = numbers;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 0 && numbers[2] === 0) return true;
  if (a === 192 && b === 0 && numbers[2] === 2) return true;
  if (a === 192 && b === 168) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a === 198 && b === 51 && numbers[2] === 100) return true;
  if (a === 203 && b === 0 && numbers[2] === 113) return true;
  if (a >= 224) return true;
  return false;
}

function isPrivateIpv6(ip: string): boolean {
  const normalized = ip.toLowerCase().split("%")[0];
  if (!normalized.includes(":")) return false;
  if (normalized === "::" || normalized === "::1") return true;
  if (normalized.startsWith("::ffff:")) {
    const mapped = normalized.slice("::ffff:".length);
    if (mapped.includes(".")) return isPrivateIpv4(mapped);
    return true;
  }
  const firstGroup = normalized.split(":")[0] || "0";
  const first = parseInt(firstGroup, 16);
  if (!Number.isFinite(first)) return true;
  if ((first & 0xfe00) === 0xfc00) return true;
  if ((first & 0xffc0) === 0xfe80) return true;
  if ((first & 0xff00) === 0xff00) return true;
  if (first === 0x2001 && (normalized.startsWith("2001:db8:") || normalized === "2001:db8::"))
    return true;
  return false;
}

export function isPrivateIp(ip: string): boolean {
  const trimmed = ip.trim().replace(/^\[|\]$/g, "");
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(trimmed)) return isPrivateIpv4(trimmed);
  if (trimmed.includes(":")) return isPrivateIpv6(trimmed);
  return false;
}

export function isBlockedBookmarkHostname(hostname: string): boolean {
  const host = hostname
    .toLowerCase()
    .replace(/^\[|\]$/g, "")
    .replace(/\.$/, "");
  if (!host) return true;
  if (host === "localhost" || host.endsWith(".localhost")) return true;
  if (host.endsWith(".local") || host.endsWith(".internal")) return true;
  if (isPrivateIp(host)) return true;
  return false;
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&#(\d+);/g, (_, code: string) =>
      Number.isFinite(Number(code)) && Number(code) <= 0x10ffff
        ? String.fromCodePoint(Number(code))
        : ""
    )
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => {
      const value = parseInt(code, 16);
      return Number.isFinite(value) && value <= 0x10ffff ? String.fromCodePoint(value) : "";
    })
    .replace(/&([a-z]+);/gi, (match, name: string) => NAMED_ENTITIES[name.toLowerCase()] ?? match);
}

export function extractBookmarkTitle(html: string): string | null {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (!match) return null;
  const title = decodeHtmlEntities(match[1])
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!title) return null;
  return title.length > 200 ? `${title.slice(0, 199).trimEnd()}…` : title;
}

function htmlAttributes(tag: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const pattern = /([a-zA-Z-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(tag)) !== null) {
    attrs[match[1].toLowerCase()] = decodeHtmlEntities(match[2] ?? match[3] ?? match[4] ?? "");
  }
  return attrs;
}

/** Finds the best declared icon URL (apple-touch-icon preferred over rel=icon). */
export function extractFaviconUrl(html: string, pageUrl: string): string | null {
  const Ctor = urlCtor();
  let best: string | null = null;
  let bestScore = 0;
  const linkPattern = /<link\b[^>]*>/gi;
  let match: RegExpExecArray | null;
  while ((match = linkPattern.exec(html)) !== null) {
    const attrs = htmlAttributes(match[0]);
    const rel = (attrs.rel ?? "").toLowerCase();
    const href = attrs.href;
    if (!href) continue;
    let score = 0;
    if (rel.split(/\s+/).includes("apple-touch-icon")) score = 3;
    else if (rel.split(/\s+/).includes("icon")) score = 2;
    else continue;
    if (attrs.sizes) {
      const size = Number.parseInt(attrs.sizes.split(/\s+/)[0], 10);
      if (Number.isFinite(size)) score += Math.min(2, size / 128);
    }
    if (score <= bestScore) continue;
    try {
      const resolved = new Ctor(href, pageUrl);
      if (resolved.protocol !== "http:" && resolved.protocol !== "https:") continue;
      best = resolved.toString();
      bestScore = score;
    } catch {
      // Ignore malformed icon URLs.
    }
  }
  return best;
}

export interface ImportedBookmark {
  url: string;
  title: string;
}

/** Parses a browser bookmarks HTML export into normalized, deduped links. */
export function parseBookmarksHtml(html: string): ImportedBookmark[] {
  const results: ImportedBookmark[] = [];
  const seen = new Set<string>();
  const anchorPattern = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;
  while ((match = anchorPattern.exec(html)) !== null && results.length < 500) {
    const attrs = htmlAttributes(`<a ${match[1]}>`);
    const href = attrs.href?.trim();
    if (!href) continue;
    const normalized = normalizeBookmarkUrl(href);
    if (!normalized || seen.has(normalized)) continue;
    const rawTitle = decodeHtmlEntities(match[2].replace(/<[^>]*>/g, " "))
      .replace(/\s+/g, " ")
      .trim();
    const title = rawTitle ? rawTitle.slice(0, 200) : bookmarkTitleFromUrl(normalized);
    seen.add(normalized);
    results.push({ url: normalized, title });
  }
  return results;
}
