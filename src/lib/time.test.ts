import { describe, expect, it } from "vitest";
import { timeAgo } from "./time";

const now = new Date("2026-12-22T12:00:00Z");
const ago = (minutes: number) => new Date(now.getTime() - minutes * 60_000);

describe("timeAgo", () => {
  it("speaks plainly", () => {
    expect(timeAgo(ago(0), now)).toBe("just now");
    expect(timeAgo(ago(5), now)).toBe("5 minutes ago");
    expect(timeAgo(ago(60 * 24), now)).toBe("yesterday");
  });

  it("has a narrow form that fits one line on a phone", () => {
    for (const minutes of [59, 60 * 23, 60 * 24 * 6, 60 * 24 * 300]) {
      expect(timeAgo(ago(minutes), now, "narrow").length).toBeLessThanOrEqual(10);
    }
  });
});
