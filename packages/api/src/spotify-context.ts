import "server-only";
import type SpotifyWebApi from "spotify-web-api-node";
import { fetchCached } from "./cache";

export type PlaybackContextInfo = { type: string; name: string } | null;

export const CONTEXT_NAME_CACHE_TTL_MS = 60 * 60 * 1000;

export async function resolveContextName(
  api: SpotifyWebApi,
  context: { uri?: string | null } | null | undefined
): Promise<PlaybackContextInfo> {
  const uri = context?.uri;
  if (!uri) return null;
  const match = uri.match(/^spotify:([^:]+):(.+)$/);
  if (!match) return null;
  const [, type, id] = match;
  if (type !== "playlist" && type !== "album" && type !== "artist" && type !== "show") {
    return null;
  }

  try {
    const name = await fetchCached(
      `spotify:context:${uri}`,
      CONTEXT_NAME_CACHE_TTL_MS,
      async () => {
        if (type === "playlist") return (await api.getPlaylist(id)).body.name;
        if (type === "album") return (await api.getAlbum(id)).body.name;
        if (type === "artist") return (await api.getArtist(id)).body.name;
        return (await api.getShow(id)).body.name;
      }
    );
    return { type, name };
  } catch {
    return null;
  }
}
