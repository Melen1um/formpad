import { describe, expect, it } from "vitest";
import { safeNext } from "./safe-next";

describe("safeNext", () => {
  it("keeps relative paths and rejects everything else", () => {
    expect(safeNext("/forms/abc/edit?x=1")).toBe("/forms/abc/edit?x=1");
    expect(safeNext("//evil.com")).toBe("/forms");
    expect(safeNext("/\\evil.com")).toBe("/forms");
    expect(safeNext("https://evil.com")).toBe("/forms");
    expect(safeNext(null)).toBe("/forms");
  });
});
