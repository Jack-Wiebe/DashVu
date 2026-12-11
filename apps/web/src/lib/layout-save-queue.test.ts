import { describe, expect, it } from "vitest";

import { createSaveQueue } from "@/lib/layout-save-queue";

function gate() {
  let open: ((ok: boolean) => void) | undefined;
  const promise = new Promise<void>((resolve, reject) => {
    open = (ok) => {
      if (ok) resolve(undefined);
      else reject(new Error("save failed"));
    };
  });
  return {
    promise,
    pass: () => open?.(true),
    fail: () => open?.(false),
  };
}

function harness() {
  const saves: string[] = [];
  const gates: Array<ReturnType<typeof gate>> = [];
  const queue = createSaveQueue();
  const save = (label: string) => {
    saves.push(label);
    const g = gate();
    gates.push(g);
    return g.promise;
  };
  return { queue, saves, gates, save };
}

describe("createSaveQueue", () => {
  it("runs one save at a time", async () => {
    const { queue, saves, gates, save } = harness();
    const first = queue.enqueue("dash-1", () => save("first"));
    const second = queue.enqueue("dash-1", () => save("second"));

    expect(saves).toEqual(["first"]);

    gates[0].pass();
    await first;
    expect(saves).toEqual(["first", "second"]);

    gates[1].pass();
    await second;
  });

  it("coalesces queued saves so only the latest snapshot runs", async () => {
    const { queue, saves, gates, save } = harness();
    const first = queue.enqueue("dash-1", () => save("first"));
    const second = queue.enqueue("dash-1", () => save("second"));
    const third = queue.enqueue("dash-1", () => save("third"));

    expect(saves).toEqual(["first"]);

    gates[0].pass();
    await first;
    expect(saves).toEqual(["first", "third"]);

    gates[1].pass();
    await Promise.all([second, third]);
  });

  it("resolves each caller only after a save carrying its change lands", async () => {
    const { queue, saves, gates, save } = harness();
    let firstDone = false;
    let secondDone = false;

    const first = queue.enqueue("dash-1", () => save("first"));
    first.then(() => (firstDone = true));
    const second = queue.enqueue("dash-1", () => save("second"));
    second.then(() => (secondDone = true));

    gates[0].pass();
    await first;
    expect(firstDone).toBe(true);
    expect(secondDone).toBe(false);
    expect(saves).toEqual(["first", "second"]);

    gates[1].pass();
    await second;
    expect(secondDone).toBe(true);
  });

  it("drains dashboards in enqueue order and keeps coalesced positions", async () => {
    const { queue, saves, gates, save } = harness();
    const busy = queue.enqueue("dash-busy", () => save("busy"));
    const a1 = queue.enqueue("dash-a", () => save("a1"));
    const b1 = queue.enqueue("dash-b", () => save("b1"));
    const a2 = queue.enqueue("dash-a", () => save("a2"));

    expect(saves).toEqual(["busy"]);

    gates[0].pass();
    await busy;
    expect(saves).toEqual(["busy", "a2"]);

    gates[1].pass();
    await Promise.all([a1, a2]);

    gates[2].pass();
    await b1;
    expect(saves).toEqual(["busy", "a2", "b1"]);
  });

  it("clears the queue, rejects every caller, and recovers after a failure", async () => {
    const { queue, saves, gates, save } = harness();
    const failing = queue.enqueue("dash-a", () => {
      saves.push("bad");
      const g = gate();
      gates.push(g);
      return g.promise;
    });
    const queuedB = queue.enqueue("dash-b", () => save("b1"));
    const queuedA = queue.enqueue("dash-a", () => save("a2"));

    const results = Promise.allSettled([failing, queuedB, queuedA]);
    gates[0].fail();

    const settled = await results;
    expect(settled.map((r) => r.status)).toEqual(["rejected", "rejected", "rejected"]);
    expect(saves).toEqual(["bad"]);

    const recovered = queue.enqueue("dash-a", () => save("recovered"));
    expect(saves).toEqual(["bad", "recovered"]);
    gates[1].pass();
    await recovered;
    expect(saves).toEqual(["bad", "recovered"]);
  });
});
