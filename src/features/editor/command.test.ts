import { describe, expect, it } from "vitest";
import { findCommand } from "./command";

describe("findCommand", () => {
  it.each([
    ["/", 0],
    ["/rating", 0],
    ["How old are you? /num", 17],
    ["Rate us /", 8],
  ])("opens the menu for %j", (text, index) => {
    expect(findCommand(text)).toBe(index);
  });

  it.each(["Yes/No", "Yes / No", "tea/coffee", "and/or", "No slash here"])("keeps %j as text", (text) => {
    expect(findCommand(text)).toBe(-1);
  });
});
