import { describe, expect, it } from "vitest";

import {
  bookmarkTitleFromUrl,
  decodeHtmlEntities,
  extractBookmarkTitle,
  extractFaviconUrl,
  faviconUrlFor,
  isBlockedBookmarkHostname,
  isPrivateIp,
  normalizeBookmarkUrl,
  parseBookmarksHtml,
} from "./bookmarks";

describe("bookmark URL helpers", () => {
  it("normalizes http(s) URLs and rejects others", () => {
    expect(normalizeBookmarkUrl("HTTPS://Example.com/#frag")).toBe("https://example.com/");
    expect(normalizeBookmarkUrl("https://example.com/path")).toBe("https://example.com/path");
    expect(normalizeBookmarkUrl("http://localhost")).toBe("http://localhost/");
    expect(normalizeBookmarkUrl("javascript:alert(1)")).toBeNull();
    expect(normalizeBookmarkUrl("https://user:pass@example.com")).toBeNull();
  });

  it("derives fallback titles and favicon URLs", () => {
    expect(bookmarkTitleFromUrl("https://www.example.com/a")).toBe("example.com");
    expect(faviconUrlFor("https://example.com/a/b")).toBe("https://example.com/favicon.ico");
  });
});

describe("SSRF helpers", () => {
  it("detects private and loopback addresses", () => {
    for (const ip of [
      "127.0.0.1",
      "10.1.2.3",
      "172.16.0.1",
      "192.168.1.1",
      "169.254.169.254",
      "100.64.0.1",
      "0.0.0.0",
      "::1",
      "fc00::1",
      "fe80::1",
      "::ffff:192.168.0.5",
    ]) {
      expect(isPrivateIp(ip)).toBe(true);
    }
    expect(isPrivateIp("93.184.216.34")).toBe(false);
    expect(isPrivateIp("2606:2800:220:1:248:1893:25c8:1946")).toBe(false);
  });

  it("blocks localhost and internal hostnames", () => {
    expect(isBlockedBookmarkHostname("localhost")).toBe(true);
    expect(isBlockedBookmarkHostname("foo.local")).toBe(true);
    expect(isBlockedBookmarkHostname("intranet.internal")).toBe(true);
    expect(isBlockedBookmarkHostname("example.com")).toBe(false);
  });
});

describe("title extraction", () => {
  it("extracts and decodes title tags", () => {
    expect(decodeHtmlEntities("Tom &amp; Jerry &#39;s &#x2F;")).toBe("Tom & Jerry 's /");
    expect(
      extractBookmarkTitle("<html><head><title> Hello &amp; World </title></head></html>")
    ).toBe("Hello & World");
    expect(extractBookmarkTitle("<title></title>")).toBeNull();
    expect(extractBookmarkTitle("<html></html>")).toBeNull();
  });

  it("discovers favicon links and parses bookmarks HTML exports", () => {
    const html = `<html><head>
      <link rel="icon" href="/favicon.png" sizes="32x32">
      <link rel="apple-touch-icon" href="https://example.com/apple.png">
    </head></html>`;
    expect(extractFaviconUrl(html, "https://example.com/page")).toBe(
      "https://example.com/apple.png"
    );
    expect(extractFaviconUrl('<link rel="icon" href="/favicon.ico">', "https://example.com/")).toBe(
      "https://example.com/favicon.ico"
    );

    const exported = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
      <DL><p>
        <DT><A HREF="https://example.com/" ADD_DATE="1">Example &amp; Co</A>
        <DT><A HREF="javascript:alert(1)">Bad</A>
        <DT><A HREF="https://example.com/#dupe">Duplicate</A>
        <DT><A HREF="https://docs.example.com/path">Docs</A>
      </DL></p>`;
    expect(parseBookmarksHtml(exported)).toEqual([
      { url: "https://example.com/", title: "Example & Co" },
      { url: "https://docs.example.com/path", title: "Docs" },
    ]);
  });
});
