export const PLAYBACK_POLL_INTERVAL_MS = 10_000;
export const DEVICES_POLL_INTERVAL_MS = 5_000;

export interface PlaybackPollState {
  visible: boolean;
  isPlaying: boolean;
  hasActiveDevice: boolean;
  devicesOpen: boolean;
}

export function getPlaybackPollInterval({
  visible,
  isPlaying,
  hasActiveDevice,
  devicesOpen,
}: PlaybackPollState): number | false {
  if (!visible || !isPlaying || !hasActiveDevice) return false;
  return devicesOpen ? DEVICES_POLL_INTERVAL_MS : PLAYBACK_POLL_INTERVAL_MS;
}

export function getDevicesPollInterval({
  visible,
  devicesOpen,
}: Pick<PlaybackPollState, "visible" | "devicesOpen">): number | false {
  return visible && devicesOpen ? DEVICES_POLL_INTERVAL_MS : false;
}
