import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SaveQueue, type SaveOutcome, type SaveState } from "./save-queue";

function setup(results: boolean[] = []) {
  const saved: string[] = [];
  const states: SaveState[] = [];
  let release: (() => void) | null = null;
  let gate = false;
  const save = vi.fn(async (value: string): Promise<SaveOutcome> => {
    if (gate) await new Promise<void>((resolve) => (release = resolve));
    saved.push(value);
    const ok = results.length ? (results.shift() as boolean) : true;
    return ok ? "ok" : "retry";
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

  it("does nothing when the value was stored elsewhere", async () => {
    const { queue, save } = setup();
    queue.change("p");
    queue.reset("p");
    expect(await queue.flush()).toBe(true);
    expect(save).not.toHaveBeenCalled();
  });

  it("stops on a fatal error and reports the message", async () => {
    const states: [SaveState, string | undefined][] = [];
    const save = vi.fn(async (): Promise<SaveOutcome> => ({ fatal: "This form no longer exists." }));
    const queue = new SaveQueue<string>("a", save, (s, m) => states.push([s, m]), { debounceMs: 100 });
    queue.change("b");
    await vi.advanceTimersByTimeAsync(150);
    expect(states.at(-1)).toEqual(["failed", "This form no longer exists."]);
    queue.change("c");
    await vi.advanceTimersByTimeAsync(60_000);
    expect(save).toHaveBeenCalledTimes(1);
  });

  it("schedules nothing after dispose but lets a flush finish", async () => {
    const { queue, saved } = setup([false]);
    queue.change("x");
    queue.dispose();
    await vi.advanceTimersByTimeAsync(5000);
    expect(saved).toEqual([]);
    await queue.flush();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(saved).toEqual(["x"]);
  });

  it("works again after a StrictMode style dispose and resume", async () => {
    const { queue, saved } = setup();
    queue.dispose();
    queue.resume();
    queue.change("after-remount");
    await vi.advanceTimersByTimeAsync(150);
    expect(saved).toEqual(["after-remount"]);
  });
});
