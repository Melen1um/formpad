export type SaveState = "saved" | "pending" | "saving" | "error" | "failed";

/** "retry" for network trouble; "fatal" when retrying cannot help (form deleted, signed out). */
export type SaveOutcome = "ok" | "retry" | { fatal: string };

type Options = { debounceMs: number; minBackoffMs: number; maxBackoffMs: number };
const DEFAULTS: Options = { debounceMs: 600, minBackoffMs: 2000, maxBackoffMs: 30_000 };

/**
 * Autosave with one request in flight at a time. Changes made during a save are sent
 * right after it; failures retry with exponential backoff. Framework free, unit tested.
 */
export class SaveQueue<T> {
  private latest: T;
  private saved: T;
  private inFlight: Promise<boolean> | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private backoff: number;
  private readonly options: Options;
  private disposed = false;
  private fatal = false;

  constructor(
    initial: T,
    private readonly save: (value: T) => Promise<SaveOutcome>,
    private readonly onState: (state: SaveState, message?: string) => void,
    options: Partial<Options> = {},
  ) {
    this.latest = initial;
    this.saved = initial;
    this.options = { ...DEFAULTS, ...options };
    this.backoff = this.options.minBackoffMs;
  }

  get current(): T {
    return this.latest;
  }

  /** The same as a call, for callbacks that must not depend on the value. */
  peek(): T {
    return this.current;
  }

  get isDirty(): boolean {
    return this.latest !== this.saved;
  }

  change(value: T): void {
    this.latest = value;
    if (this.fatal) return;
    if (!this.inFlight) this.onState("pending");
    this.schedule(this.options.debounceMs);
  }

  /** Adopt a value the server already stored (publishing normalises the draft). */
  reset(value: T): void {
    this.latest = value;
    this.saved = value;
    if (!this.inFlight) this.onState("saved");
  }

  /** Wait for a running save without starting a new one. */
  async idle(): Promise<void> {
    this.clearTimer();
    if (this.inFlight) await this.inFlight;
  }

  /** Save everything now. Resolves true when nothing is left unsaved. */
  async flush(): Promise<boolean> {
    await this.idle();
    return this.run();
  }

  /** No more timers after this; a save already running still finishes. */
  dispose(): void {
    this.disposed = true;
    this.clearTimer();
  }

  /**
   * Undo dispose(). React StrictMode unmounts and remounts effects once in development,
   * so the owner calls this on every mount.
   */
  resume(): void {
    this.disposed = false;
    if (this.isDirty && !this.inFlight && !this.fatal) this.schedule(this.options.debounceMs);
  }

  private schedule(ms: number) {
    this.clearTimer();
    if (this.disposed) return;
    this.timer = setTimeout(() => void this.run(), ms);
  }

  private clearTimer() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  private run(): Promise<boolean> {
    if (this.inFlight) return this.inFlight;
    if (this.fatal) return Promise.resolve(false);
    if (!this.isDirty) {
      this.onState("saved");
      return Promise.resolve(true);
    }
    const snapshot = this.latest;
    this.onState("saving");
    const attempt = this.save(snapshot)
      .catch((): SaveOutcome => "retry")
      .then((outcome) => {
        this.inFlight = null;
        if (typeof outcome === "object") {
          this.fatal = true;
          this.clearTimer();
          this.onState("failed", outcome.fatal);
          return false;
        }
        if (outcome === "retry") {
          this.onState("error");
          const wait = this.backoff;
          this.backoff = Math.min(this.backoff * 2, this.options.maxBackoffMs);
          this.schedule(wait);
          return false;
        }
        this.saved = snapshot;
        this.backoff = this.options.minBackoffMs;
        if (this.isDirty) return this.run();
        this.onState("saved");
        return true;
      });
    this.inFlight = attempt;
    return attempt;
  }
}
