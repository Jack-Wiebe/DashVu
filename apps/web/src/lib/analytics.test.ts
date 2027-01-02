import { describe, expect, it } from "vitest";

import { shouldEnableAnalytics } from "./analytics";

describe("shouldEnableAnalytics", () => {
  it("enables analytics only on Vercel deployments", () => {
    expect(shouldEnableAnalytics({ VERCEL: "1" })).toBe(true);
    expect(shouldEnableAnalytics({ VERCEL: "0" })).toBe(false);
    expect(shouldEnableAnalytics({})).toBe(false);
  });
});
