import { describe, expect, it } from "vitest";
import { parseMetricValue } from "./parseMetricValue";

describe("parseMetricValue", () => {
  it.each(["", "   ", "abc", "1,234.5", "1,2,3", "Infinity"])(
    "refuses %j instead of guessing",
    input => expect(parseMetricValue(input)).toBeNull()
  );

  it.each([
    ["91.4", 91.4],
    ["91,4", 91.4],
    [" 55000 ", 55000],
    ["0", 0],
  ])("reads %j as %d", (input, expected) =>
    expect(parseMetricValue(input)).toBe(expected)
  );
});
