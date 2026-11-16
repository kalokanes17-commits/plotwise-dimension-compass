import { describe, expect, it } from "vitest";

import { calculateArea, calculatePerimeter, calculateVolume, parseMeasurement } from "./calc";

describe("calculator", () => {
  it("area = length × width in meters", () => {
    expect(calculateArea(5, 4)).toBe(20);
  });
  it("converts centimeters to square meters", () => {
    expect(calculateArea(500, 400, "cm")).toBe(20);
  });
  it("volume = length × width × height", () => {
    expect(calculateVolume(5, 4, 2.7)).toBeCloseTo(54, 10);
  });
  it("perimeter = 2 × (length + width)", () => {
    expect(calculatePerimeter(5, 4)).toBe(18);
  });
  it("accepts comma decimals", () => {
    expect(parseMeasurement("2,5")).toEqual({ ok: true, value: 2.5 });
  });
  it("rejects empty, zero, negative, text and exponent input", () => {
    expect(parseMeasurement("")).toEqual({ ok: false, error: "required" });
    expect(parseMeasurement("0")).toEqual({ ok: false, error: "nonPositive" });
    expect(parseMeasurement("-3")).toEqual({ ok: false, error: "nonPositive" });
    expect(parseMeasurement("abc")).toEqual({ ok: false, error: "invalid" });
    expect(parseMeasurement("1e5")).toEqual({ ok: false, error: "invalid" });
  });
  it("rejects dimensions above 10 000 m", () => {
    expect(parseMeasurement("10001")).toEqual({ ok: false, error: "tooLarge" });
    expect(parseMeasurement("1000001", "cm")).toEqual({ ok: false, error: "tooLarge" });
  });
});
