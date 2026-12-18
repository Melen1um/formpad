export type SaveState = "saved" | "pending" | "saving" | "error";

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

  constructor(
    initial: T,
    private readonly save: (value: T) => Promise<boolean>,
    private readonly onState: (state: SaveState) => void,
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

  get isDirty(): boolean {
    return this.latest !== this.saved;
  }

  change(value: T): void {
    this.latest = value;
    if (!this.inFlight) this.onState("pending");
    this.schedule(this.options.debounceMs);
  }

  /** Record a value that was stored by another request (publishing). */
  markSaved(value: T): void {
    this.saved = value;
    if (!this.isDirty && !this.inFlight) this.onState("saved");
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

  dispose(): void {
    this.clearTimer();
  }

  private schedule(ms: number) {
    this.clearTimer();
    this.timer = setTimeout(() => void this.run(), ms);
  }

  private clearTimer() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  private run(): Promise<boolean> {
    if (this.inFlight) return this.inFlight;
    if (!this.isDirty) {
      this.onState("saved");
      return Promise.resolve(true);
    }
    const snapshot = this.latest;
    this.onState("saving");
    const attempt = this.save(snapshot)
      .catch(() => false)
      .then((ok) => {
        this.inFlight = null;
        if (!ok) {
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
