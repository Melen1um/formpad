import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SaveQueue, type SaveState } from "./save-queue";

function setup(results: boolean[] = []) {
  const saved: string[] = [];
  const states: SaveState[] = [];
  let release: (() => void) | null = null;
  let gate = false;
  const save = vi.fn(async (value: string) => {
    if (gate) await new Promise<void>((resolve) => (release = resolve));
    saved.push(value);
    return results.length ? (results.shift() as boolean) : true;
  });
  const queue = new SaveQueue<string>("v0", save, (s) => states.push(s), { debounceMs: 100, minBackoffMs: 1000 });
  return {
    queue,
    save,
    saved,
    states,
    hold: () => (gate = true),
    open: () => {
      gate = false;
      release?.();
    },
  };
}

describe("SaveQueue", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("debounces rapid changes into one save", async () => {
    const { queue, saved, states } = setup();
    queue.change("a");
    queue.change("ab");
    queue.change("abc");
    await vi.advanceTimersByTimeAsync(150);
    expect(saved).toEqual(["abc"]);
    expect(states.at(-1)).toBe("saved");
    expect(queue.isDirty).toBe(false);
  });

  it("sends changes made during a save right after it", async () => {
    const t = setup();
    t.hold();
    t.queue.change("one");
    await vi.advanceTimersByTimeAsync(150);
    t.queue.change("two");
    t.open();
    const done = t.queue.flush();
    await vi.advanceTimersByTimeAsync(0);
    await done;
    expect(t.saved).toEqual(["one", "two"]);
    expect(t.queue.isDirty).toBe(false);
  });

  it("retries failures with backoff", async () => {
    const { queue, saved, states } = setup([false, true]);
    queue.change("x");
    await vi.advanceTimersByTimeAsync(150);
    expect(states).toContain("error");
    expect(queue.isDirty).toBe(true);
    await vi.advanceTimersByTimeAsync(1000);
    expect(saved).toEqual(["x", "x"]);
    expect(states.at(-1)).toBe("saved");
  });

  it("treats a thrown error as a failure", async () => {
    const states: SaveState[] = [];
    const queue = new SaveQueue<string>("a", () => Promise.reject(new Error("offline")), (s) => states.push(s));
    queue.change("b");
    expect(await queue.flush()).toBe(false);
    expect(states.at(-1)).toBe("error");
    queue.dispose();
  });

  it("does nothing when values were saved elsewhere", async () => {
    const { queue, save } = setup();
    queue.change("p");
    queue.markSaved("p");
    expect(await queue.flush()).toBe(true);
    expect(save).not.toHaveBeenCalled();
  });
});
