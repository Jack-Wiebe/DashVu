/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  dashboardScrollKey,
  readScrollOffset,
  removeScrollOffset,
  writeScrollOffset,
} from "./dashboard-scroll";

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("dashboard scroll storage", () => {
  it("reads, writes, and removes offsets per dashboard", () => {
    expect(readScrollOffset("d1")).toBeNull();

    writeScrollOffset("d1", 420.4);
    writeScrollOffset("d2", 75);

    expect(readScrollOffset("d1")).toBe(420);
    expect(readScrollOffset("d2")).toBe(75);
    expect(localStorage.getItem(dashboardScrollKey("d1"))).toBe("420");

    removeScrollOffset("d1");

    expect(readScrollOffset("d1")).toBeNull();
    expect(readScrollOffset("d2")).toBe(75);
  });

  it("treats malformed or negative stored values as missing", () => {
    for (const value of ["not-a-number", "-10", "Infinity", "NaN", ""]) {
      localStorage.setItem(dashboardScrollKey("d1"), value);
      expect(readScrollOffset("d1")).toBeNull();
    }
  });

  it("ignores invalid offsets when writing", () => {
    writeScrollOffset("d1", 300);
    writeScrollOffset("d1", -1);
    writeScrollOffset("d1", Number.NaN);
    writeScrollOffset("d1", Number.POSITIVE_INFINITY);

    expect(readScrollOffset("d1")).toBe(300);
  });

  it("stays functional when localStorage methods throw", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("blocked");
    });

    expect(readScrollOffset("d1")).toBeNull();
    expect(() => writeScrollOffset("d1", 100)).not.toThrow();
    expect(() => removeScrollOffset("d1")).not.toThrow();
  });

  it("stays functional when localStorage itself is unavailable", () => {
    vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
      throw new Error("denied");
    });

    expect(readScrollOffset("d1")).toBeNull();
    expect(() => writeScrollOffset("d1", 100)).not.toThrow();
    expect(() => removeScrollOffset("d1")).not.toThrow();
  });
});
