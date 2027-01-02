/** @vitest-environment jsdom */
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import SpotifyWidget from "./SpotifyWidget";

type PollInterval =
  | number
  | false
  | undefined
  | ((query: { state: { data: unknown } }) => number | false | undefined);

const mocks = vi.hoisted(() => ({
  playbackOptions: null as {
    refetchInterval?: PollInterval;
    refetchOnWindowFocus?: boolean;
  } | null,
  playbackData: {
    is_playing: true,
    item: null,
    device: { id: "device-1", name: "Desktop", type: "Computer", is_active: true },
    context: null,
    context_uri: null,
    shuffle_state: false,
    repeat_state: "off",
    progress_ms: 0,
  },
}));

vi.mock("@/lib/trpc/client", () => {
  const mutation = () => ({
    mutate: vi.fn(),
    isPending: false,
    variables: undefined,
    reset: vi.fn(),
  });

  return {
    trpc: {
      useUtils: () => ({
        spotify: {
          getPlaybackState: {
            cancel: vi.fn(),
            setData: vi.fn(),
            getData: vi.fn(),
          },
        },
      }),
      spotify: {
        getPlaybackState: {
          useQuery: (_input: unknown, options: typeof mocks.playbackOptions) => {
            mocks.playbackOptions = options;
            return { data: mocks.playbackData, refetch: vi.fn() };
          },
        },
        getPlaylists: { useQuery: () => ({ data: [], isLoading: false }) },
        getDevices: {
          useQuery: () => ({ data: [], isLoading: false, error: null, refetch: vi.fn() }),
        },
        play: { useMutation: mutation },
        pause: { useMutation: mutation },
        next: { useMutation: mutation },
        previous: { useMutation: mutation },
        playContext: { useMutation: mutation },
        setShuffle: { useMutation: mutation },
        setRepeat: { useMutation: mutation },
        transferPlayback: { useMutation: mutation },
      },
    },
  };
});

vi.mock("next-auth/react", () => ({
  useSession: () => ({
    data: { user: { hasSpotify: true, name: "Test", image: null } },
    status: "authenticated",
  }),
  signIn: vi.fn(),
}));

vi.mock("next/image", () => ({
  default: () => null,
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: vi.fn() }),
}));

beforeEach(() => {
  mocks.playbackOptions = null;
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("SpotifyWidget polling", () => {
  it("polls playback only while playing with an active device and a visible tab", () => {
    render(<SpotifyWidget widgetId="w1" />);

    const options = mocks.playbackOptions;
    expect(options?.refetchOnWindowFocus).toBe(true);
    const interval = options?.refetchInterval as (query: {
      state: { data: unknown };
    }) => number | false | undefined;
    expect(typeof interval).toBe("function");

    const query = (data: unknown) => ({ state: { data } });
    expect(interval(query(mocks.playbackData))).toBe(10_000);
    expect(interval(query({ ...mocks.playbackData, is_playing: false }))).toBe(false);
    expect(interval(query({ ...mocks.playbackData, device: null }))).toBe(false);
    expect(interval(query(null))).toBe(false);

    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });

    const hiddenInterval = mocks.playbackOptions?.refetchInterval as typeof interval;
    expect(hiddenInterval(query(mocks.playbackData))).toBe(false);
  });
});
