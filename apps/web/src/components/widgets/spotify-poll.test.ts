import { describe, expect, it } from "vitest";

import { getDevicesPollInterval, getPlaybackPollInterval } from "./spotify-poll";

describe("getPlaybackPollInterval", () => {
  const playing = {
    visible: true,
    isPlaying: true,
    hasActiveDevice: true,
    devicesOpen: false,
  };

  it("polls every 10 seconds while playing with an active device and visible tab", () => {
    expect(getPlaybackPollInterval(playing)).toBe(10_000);
  });

  it("polls every 5 seconds while the device menu is open", () => {
    expect(getPlaybackPollInterval({ ...playing, devicesOpen: true })).toBe(5_000);
  });

  it("stops polling while paused", () => {
    expect(getPlaybackPollInterval({ ...playing, isPlaying: false })).toBe(false);
  });

  it("stops polling when there is no active device", () => {
    expect(getPlaybackPollInterval({ ...playing, hasActiveDevice: false })).toBe(false);
  });

  it("stops polling when the tab is hidden", () => {
    expect(getPlaybackPollInterval({ ...playing, visible: false })).toBe(false);
  });
});

describe("getDevicesPollInterval", () => {
  it("polls every 5 seconds while open and visible", () => {
    expect(getDevicesPollInterval({ visible: true, devicesOpen: true })).toBe(5_000);
  });

  it("stops polling when the menu is closed or the tab is hidden", () => {
    expect(getDevicesPollInterval({ visible: true, devicesOpen: false })).toBe(false);
    expect(getDevicesPollInterval({ visible: false, devicesOpen: true })).toBe(false);
  });
});
