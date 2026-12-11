import { describe, expect, it } from "vitest";

import { planGroupAssignments, type WidgetGroupInput } from "./groups";

const owned = new Map([
  ["g-a", "spotify"],
  ["g-b", "news"],
]);

describe("planGroupAssignments", () => {
  it("keeps a supplied group that is owned and kind-matched", () => {
    const widgets: WidgetGroupInput[] = [{ id: "w-1", kind: "spotify", groupId: "g-a" }];

    const plan = planGroupAssignments(widgets, owned);

    expect(plan.direct.get("w-1")).toBe("g-a");
    expect(plan.defaults).toEqual([]);
  });

  it("drops a supplied group whose kind does not match the widget", () => {
    const widgets: WidgetGroupInput[] = [{ id: "w-1", kind: "news", groupId: "g-a" }];

    const plan = planGroupAssignments(widgets, owned);

    expect(plan.direct.has("w-1")).toBe(false);
    expect(plan.defaults).toEqual([{ kind: "news", name: undefined }]);
  });

  it("drops a supplied group that is not in the ownership lookup", () => {
    const widgets: WidgetGroupInput[] = [{ id: "w-1", kind: "spotify", groupId: "g-other" }];

    const plan = planGroupAssignments(widgets, owned);

    expect(plan.direct.has("w-1")).toBe(false);
    expect(plan.defaults).toEqual([{ kind: "spotify", name: undefined }]);
  });

  it("routes widgets without a groupId to the default for their kind", () => {
    const widgets: WidgetGroupInput[] = [
      { id: "w-1", kind: "weather" },
      { id: "w-2", kind: "weather", instanceName: "Patio" },
    ];

    const plan = planGroupAssignments(widgets, owned);

    expect(plan.direct.size).toBe(0);
    expect(plan.defaults).toEqual([{ kind: "weather", name: undefined }]);
  });

  it("dedupes kinds and keeps the first-seen instance name", () => {
    const widgets: WidgetGroupInput[] = [
      { id: "w-1", kind: "spotify", instanceName: "First" },
      { id: "w-2", kind: "spotify", instanceName: "Second" },
      { id: "w-3", kind: "gallery" },
    ];

    const plan = planGroupAssignments(widgets, owned);

    expect(plan.defaults).toEqual([
      { kind: "spotify", name: "First" },
      { kind: "gallery", name: undefined },
    ]);
  });

  it("splits mixed valid and invalid widgets correctly", () => {
    const widgets: WidgetGroupInput[] = [
      { id: "w-1", kind: "spotify", groupId: "g-a" },
      { id: "w-2", kind: "news", groupId: "g-a" },
      { id: "w-3", kind: "news", groupId: "g-b" },
      { id: "w-4", kind: "weather" },
    ];

    const plan = planGroupAssignments(widgets, owned);

    expect(plan.direct).toEqual(
      new Map([
        ["w-1", "g-a"],
        ["w-3", "g-b"],
      ])
    );
    expect(plan.defaults).toEqual([
      { kind: "news", name: undefined },
      { kind: "weather", name: undefined },
    ]);
  });

  it("handles an empty widget list", () => {
    const plan = planGroupAssignments([], owned);

    expect(plan.direct.size).toBe(0);
    expect(plan.defaults).toEqual([]);
  });
});
