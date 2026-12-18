import { describe, expect, it } from "vitest";
import { safeNext } from "./safe-next";

describe("safeNext", () => {
  it("keeps relative paths", () => {
    expect(safeNext("/forms/abc/edit?x=1#top")).toBe("/forms/abc/edit?x=1#top");
  });

  it.each([
    "//evil.com",
    "/\\evil.com",
    "/\t/evil.com",
    "/\n/evil.com",
    "/\r/evil.com",
    "/.//evil.com",
    "/a/..//evil.com",
    "/%2e//evil.com",
    "https://evil.com",
    "javascript:alert(1)",
    "",
  ])("rejects %j", (value) => {
    expect(safeNext(value)).toBe("/forms");
  });

  it("falls back for missing values", () => {
    expect(safeNext(null)).toBe("/forms");
    expect(safeNext(undefined, "/")).toBe("/");
  });
});
