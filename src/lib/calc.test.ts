import { describe, expect, it } from "vitest";

import {
  calculateArea,
  calculatePerimeter,
  calculateVolume,
  calculateScale,
  convertLength,
  parseMeasurement,
  parsePositiveNumber,
  runCalculation,
} from "./calc";

describe("calculator", () => {
  it("area = length × width in meters", () => {
    expect(calculateArea(5, 4)).toBe(20);
  });
  it("converts centimeters to square meters", () => {
    expect(calculateArea(500, 400, "cm")).toBe(20);
  });
  it("converts millimeters to square meters", () => {
    expect(calculateArea(5000, 4000, "mm")).toBeCloseTo(20, 10);
  });
  it("volume = length × width × height", () => {
    expect(calculateVolume(5, 4, 2.7)).toBeCloseTo(54, 10);
  });
  it("perimeter = 2 × (length + width)", () => {
    expect(calculatePerimeter(5, 4)).toBe(18);
  });
  it("converts between m, cm and mm", () => {
    expect(convertLength(2.7, "m", "mm")).toBe(2700);
    expect(convertLength(90, "cm", "m")).toBe(0.9);
    expect(convertLength(1200, "mm", "cm")).toBe(120);
  });
  it("shows calculation steps and final answer", () => {
    const r = runCalculation("volume", { length: 500, width: 400, height: 270 }, "cm");
    expect(r.answer).toBe("54 м³");
    expect(r.formula).toBe("V = a × b × h");
    expect(r.steps.length).toBeGreaterThan(2);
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
    expect(parseMeasurement("10000001", "mm")).toEqual({ ok: false, error: "tooLarge" });
  });
});

describe("requested room 8 × 5 × 3.5 m", () => {
  it("area is 40 square meters", () => {
    expect(calculateArea(8, 5)).toBe(40);
  });
  it("perimeter is 26 meters", () => {
    expect(calculatePerimeter(8, 5)).toBe(26);
  });
  it("volume is 140 cubic meters", () => {
    expect(calculateVolume(8, 5, 3.5)).toBe(140);
  });
});

describe("scale calculator", () => {
  it("converts 6 m at 1:100 to 60 mm on the drawing", () => {
    const result = calculateScale({
      mode: "real-to-drawing",
      length: 6,
      lengthUnit: "m",
      outputUnit: "mm",
      n1: 100,
    });
    expect(result.value).toBe(60);
    expect(result.unit).toBe("mm");
  });
  it("converts 35 mm at 1:50 to a real size of 1.75 m", () => {
    const result = calculateScale({
      mode: "drawing-to-real",
      length: 35,
      lengthUnit: "mm",
      outputUnit: "m",
      n1: 50,
    });
    expect(result.value).toBe(1.75);
    expect(result.unit).toBe("m");
  });
  it("converts an 80 mm drawing from 1:100 to 160 mm at 1:50", () => {
    const result = calculateScale({
      mode: "between-scales",
      length: 80,
      lengthUnit: "mm",
      outputUnit: "mm",
      n1: 100,
      n2: 50,
    });
    expect(result.value).toBe(160);
  });
  it("calculates printing from 1:100 to 1:50 as 200 percent", () => {
    expect(calculateScale({ mode: "print-percent", n1: 100, n2: 50 }).value).toBe(200);
  });
  it("calculates printing from 1:100 to 1:200 as 50 percent", () => {
    expect(calculateScale({ mode: "print-percent", n1: 100, n2: 200 }).value).toBe(50);
  });
  it("normalizes centimeters before converting between scales", () => {
    const result = calculateScale({
      mode: "between-scales",
      length: 8,
      lengthUnit: "cm",
      outputUnit: "cm",
      n1: 100,
      n2: 50,
    });
    expect(result.inputMillimeters).toBe(80);
    expect(result.value).toBe(16);
  });
  it("accepts decimal comma and dot for lengths and custom denominators", () => {
    expect(parsePositiveNumber("2,5")).toEqual({ ok: true, value: 2.5 });
    expect(parsePositiveNumber("2.5")).toEqual({ ok: true, value: 2.5 });
  });
  it("rejects empty, negative, zero, text, exponent and infinite scale inputs", () => {
    expect(parsePositiveNumber("")).toEqual({ ok: false, error: "required" });
    expect(parsePositiveNumber("-2")).toEqual({ ok: false, error: "nonPositive" });
    expect(parsePositiveNumber("0")).toEqual({ ok: false, error: "nonPositive" });
    expect(parsePositiveNumber("abc")).toEqual({ ok: false, error: "invalid" });
    expect(parsePositiveNumber("1e3")).toEqual({ ok: false, error: "invalid" });
    expect(parsePositiveNumber("Infinity")).toEqual({ ok: false, error: "invalid" });
  });
});
