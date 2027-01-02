import { beforeEach, describe, expect, it, vi } from "vitest";
import type SpotifyWebApi from "spotify-web-api-node";

import { clearCache } from "./cache";
import { resolveContextName } from "./spotify-context";

function createApi() {
  const getPlaylist = vi.fn().mockResolvedValue({ body: { name: "Focus" } });
  const getAlbum = vi.fn().mockResolvedValue({ body: { name: "Album" } });
  const getArtist = vi.fn().mockResolvedValue({ body: { name: "Artist" } });
  const getShow = vi.fn().mockResolvedValue({ body: { name: "Show" } });
  return {
    api: { getPlaylist, getAlbum, getArtist, getShow } as unknown as SpotifyWebApi,
    getPlaylist,
    getAlbum,
    getArtist,
    getShow,
  };
}

beforeEach(() => {
  clearCache();
});

describe("resolveContextName", () => {
  it("returns null without calling the API for missing or unsupported contexts", async () => {
    const { api, getPlaylist, getAlbum, getArtist, getShow } = createApi();

    expect(await resolveContextName(api, null)).toBeNull();
    expect(await resolveContextName(api, { uri: "not-a-spotify-uri" })).toBeNull();
    expect(await resolveContextName(api, { uri: "spotify:user:someone" })).toBeNull();

    expect(getPlaylist).not.toHaveBeenCalled();
    expect(getAlbum).not.toHaveBeenCalled();
    expect(getArtist).not.toHaveBeenCalled();
    expect(getShow).not.toHaveBeenCalled();
  });

  it("caches a resolved playlist name per context URI", async () => {
    const { api, getPlaylist } = createApi();
    const context = { uri: "spotify:playlist:abc" };

    expect(await resolveContextName(api, context)).toEqual({ type: "playlist", name: "Focus" });
    expect(await resolveContextName(api, context)).toEqual({ type: "playlist", name: "Focus" });

    expect(getPlaylist).toHaveBeenCalledTimes(1);
    expect(getPlaylist).toHaveBeenCalledWith("abc");
  });

  it("resolves album, artist, and show contexts independently", async () => {
    const { api, getAlbum, getArtist, getShow } = createApi();

    expect(await resolveContextName(api, { uri: "spotify:album:one" })).toEqual({
      type: "album",
      name: "Album",
    });
    expect(await resolveContextName(api, { uri: "spotify:artist:two" })).toEqual({
      type: "artist",
      name: "Artist",
    });
    expect(await resolveContextName(api, { uri: "spotify:show:three" })).toEqual({
      type: "show",
      name: "Show",
    });

    expect(getAlbum).toHaveBeenCalledWith("one");
    expect(getArtist).toHaveBeenCalledWith("two");
    expect(getShow).toHaveBeenCalledWith("three");
  });

  it("does not cache failed lookups and retries on the next call", async () => {
    const getPlaylist = vi
      .fn()
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValueOnce({ body: { name: "Recovered" } });
    const api = {
      getPlaylist,
      getAlbum: vi.fn(),
      getArtist: vi.fn(),
      getShow: vi.fn(),
    } as unknown as SpotifyWebApi;
    const context = { uri: "spotify:playlist:retry" };

    expect(await resolveContextName(api, context)).toBeNull();
    expect(await resolveContextName(api, context)).toEqual({
      type: "playlist",
      name: "Recovered",
    });
    expect(getPlaylist).toHaveBeenCalledTimes(2);
  });
});
