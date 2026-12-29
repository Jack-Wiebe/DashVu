import { describe, expect, it, vi } from "vitest";

import { BookmarkFetchError, fetchBookmarkIcon, fetchBookmarkMetadata } from "./bookmarks";

const publicLookup = (() =>
  Promise.resolve([
    { address: "93.184.216.34", family: 4 },
  ])) as unknown as typeof import("node:dns/promises").lookup;

describe("fetchBookmarkMetadata", () => {
  it("rejects private IP literals and hostnames resolving to private addresses", async () => {
    const fetchFn = vi.fn();
    await expect(
      fetchBookmarkMetadata("http://127.0.0.1/", {
        lookupFn: publicLookup,
        fetchFn: fetchFn as unknown as typeof fetch,
      })
    ).rejects.toMatchObject({ code: "blocked" });
    await expect(
      fetchBookmarkMetadata("http://localhost/", {
        lookupFn: publicLookup,
        fetchFn: fetchFn as unknown as typeof fetch,
      })
    ).rejects.toMatchObject({ code: "blocked" });
    expect(fetchFn).not.toHaveBeenCalled();

    const privateLookup = (() =>
      Promise.resolve([
        { address: "10.0.0.5", family: 4 },
      ])) as unknown as typeof import("node:dns/promises").lookup;
    await expect(
      fetchBookmarkMetadata("https://internal.example/", {
        lookupFn: privateLookup,
        fetchFn: fetchFn as unknown as typeof fetch,
      })
    ).rejects.toBeInstanceOf(BookmarkFetchError);
  });

  it("follows redirects manually with revalidation and extracts the title", async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(null, { status: 301, headers: { location: "https://example.com/final" } })
      )
      .mockResolvedValueOnce(
        new Response(
          '<html><head><title>Example &amp; Co</title><link rel="apple-touch-icon" href="/apple.png"></head></html>',
          { status: 200, headers: { "content-type": "text/html" } }
        )
      );
    const lookupFn = vi.fn(async () => [{ address: "93.184.216.34", family: 4 }]);
    const result = await fetchBookmarkMetadata("https://example.com/start", {
      lookupFn: lookupFn as unknown as typeof import("node:dns/promises").lookup,
      fetchFn: fetchFn as unknown as typeof fetch,
    });

    expect(result).toEqual({
      url: "https://example.com/final",
      title: "Example & Co",
      faviconUrl: "https://example.com/apple.png",
    });
    expect(fetchFn).toHaveBeenCalledTimes(2);
    expect(fetchFn.mock.calls[0][1]).toMatchObject({ redirect: "manual" });
    expect(lookupFn).toHaveBeenCalledTimes(2);
  });

  it("fetches icons through redirects and enforces image type/size guards", async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(null, {
          status: 302,
          headers: { location: "https://icons.example.com/favicon.ico" },
        })
      )
      .mockResolvedValueOnce(
        new Response(new Uint8Array([1, 2, 3]), {
          status: 200,
          headers: { "content-type": "image/x-icon" },
        })
      );
    const lookupFn = vi.fn(async () => [{ address: "93.184.216.34", family: 4 }]);
    const icon = await fetchBookmarkIcon("https://example.com/favicon.ico", {
      lookupFn: lookupFn as unknown as typeof import("node:dns/promises").lookup,
      fetchFn: fetchFn as unknown as typeof fetch,
    });
    expect(icon.contentType).toBe("image/x-icon");
    expect([...icon.bytes]).toEqual([1, 2, 3]);
    expect(lookupFn).toHaveBeenCalledTimes(2);

    const badTypeFetch = vi.fn(
      async () =>
        new Response("<html></html>", { status: 200, headers: { "content-type": "text/html" } })
    );
    await expect(
      fetchBookmarkIcon("https://example.com/icon", {
        lookupFn: lookupFn as unknown as typeof import("node:dns/promises").lookup,
        fetchFn: badTypeFetch as unknown as typeof fetch,
      })
    ).rejects.toMatchObject({ code: "unsupported" });

    const bigFetch = vi.fn(
      async () =>
        new Response(new Uint8Array([1]), {
          status: 200,
          headers: { "content-type": "image/png", "content-length": "999999" },
        })
    );
    await expect(
      fetchBookmarkIcon("https://example.com/icon.png", {
        lookupFn: lookupFn as unknown as typeof import("node:dns/promises").lookup,
        fetchFn: bigFetch as unknown as typeof fetch,
        maxBytes: 1024,
      })
    ).rejects.toMatchObject({ code: "too-large" });
  });

  it("falls back to the hostname for non-HTML responses", async () => {
    const fetchFn = vi.fn(
      async () =>
        new Response("binary", { status: 200, headers: { "content-type": "application/pdf" } })
    );
    const lookupFn = async () => [{ address: "93.184.216.34", family: 4 }];
    const result = await fetchBookmarkMetadata("https://www.example.com/file.pdf", {
      lookupFn: lookupFn as unknown as typeof import("node:dns/promises").lookup,
      fetchFn: fetchFn as unknown as typeof fetch,
    });
    expect(result.title).toBe("example.com");
    expect(result.faviconUrl).toBeNull();
  });
});
