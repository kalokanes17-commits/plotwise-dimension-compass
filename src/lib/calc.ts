export type LengthUnit = "m" | "cm" | "mm";
export const LENGTH_UNITS: LengthUnit[] = ["m", "cm", "mm"];

/** Largest accepted dimension, in meters. */
export const MAX_METERS = 10_000;

const TO_METERS: Record<LengthUnit, number> = { m: 1, cm: 0.01, mm: 0.001 };
const TO_MILLIMETERS: Record<LengthUnit, number> = { m: 1000, cm: 10, mm: 1 };

export type MeasurementError = "required" | "invalid" | "nonPositive" | "tooLarge";
export type ParseResult = { ok: true; value: number } | { ok: false; error: MeasurementError };

const NUMBER_PATTERN = /^\d+(?:[.,]\d+)?$/;

export function toMeters(value: number, unit: LengthUnit) {
  return value * TO_METERS[unit];
}

/** Convert a length between m, cm and mm (exact decimal factors). */
export function convertLength(value: number, from: LengthUnit, to: LengthUnit) {
  // Integer factor math avoids float drift like 0.1 * 1000 = 100.00000000000001.
  const MM: Record<LengthUnit, number> = { m: 1000, cm: 10, mm: 1 };
  return round((value * MM[from]) / MM[to], 6);
}

/**
 * Parse a user-typed length. Accepts "4", "4.5" and "4,5"; rejects empty input,
 * negatives, zero, exponents, text and values above MAX_METERS.
 */
export function parseMeasurement(raw: string, unit: LengthUnit = "m"): ParseResult {
  const text = raw.trim().replace(/\s+/g, "").replace(",", ".");
  if (text === "") return { ok: false, error: "required" };
  if (!NUMBER_PATTERN.test(text)) {
    return { ok: false, error: /^-\d/.test(text) ? "nonPositive" : "invalid" };
  }
  const value = Number(text);
  if (!Number.isFinite(value)) return { ok: false, error: "invalid" };
  if (value <= 0) return { ok: false, error: "nonPositive" };
  if (toMeters(value, unit) > MAX_METERS) return { ok: false, error: "tooLarge" };
  return { ok: true, value };
}

export function round(value: number, digits = 2) {
  const f = 10 ** digits;
  return Math.round((value + Number.EPSILON) * f) / f;
}

/** Inputs in the given unit; area returned in m². */
export function calculateArea(length: number, width: number, unit: LengthUnit = "m") {
  return toMeters(length, unit) * toMeters(width, unit);
}

/** Inputs in the given unit; perimeter returned in m. */
export function calculatePerimeter(length: number, width: number, unit: LengthUnit = "m") {
  return 2 * (toMeters(length, unit) + toMeters(width, unit));
}

/** Inputs in the given unit; volume returned in m³. */
export function calculateVolume(
  length: number,
  width: number,
  height: number,
  unit: LengthUnit = "m",
) {
  return calculateArea(length, width, unit) * toMeters(height, unit);
}

const formatter = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 });
const preciseFormatter = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 6 });

export function formatNumber(value: number) {
  return formatter.format(round(value));
}

export function formatPrecise(value: number) {
  return preciseFormatter.format(value);
}

export const UNIT_SYMBOL: Record<LengthUnit, string> = { m: "м", cm: "см", mm: "мм" };

export type ScaleMode = "real-to-drawing" | "drawing-to-real" | "between-scales" | "print-percent";
export const SCALE_PRESETS = [20, 25, 50, 75, 100, 200, 500] as const;

export interface ScaleCalculationInput {
  mode: ScaleMode;
  length?: number | undefined;
  lengthUnit?: LengthUnit | undefined;
  outputUnit?: LengthUnit | undefined;
  n1: number;
  n2?: number | undefined;
}

export interface ScaleCalculationResult {
  mode: ScaleMode;
  value: number;
  unit: LengthUnit | "percent";
  inputMillimeters?: number | undefined;
  outputMillimeters?: number | undefined;
  n1: number;
  n2?: number | undefined;
}

/** Parse a positive unitless value such as a scale denominator. */
export function parsePositiveNumber(raw: string): ParseResult {
  const text = raw.trim().replace(/\s+/g, "").replace(",", ".");
  if (text === "") return { ok: false, error: "required" };
  if (!NUMBER_PATTERN.test(text)) {
    return { ok: false, error: /^-\d/.test(text) ? "nonPositive" : "invalid" };
  }
  const value = Number(text);
  if (!Number.isFinite(value)) return { ok: false, error: "invalid" };
  if (value <= 0) return { ok: false, error: "nonPositive" };
  return { ok: true, value };
}

export function toMillimeters(value: number, unit: LengthUnit) {
  return value * TO_MILLIMETERS[unit];
}

export function fromMillimeters(value: number, unit: LengthUnit) {
  return value / TO_MILLIMETERS[unit];
}

/**
 * Deterministic scale conversion. Every length is normalized to millimeters before
 * applying the scale, and only the displayed result is rounded by its formatter.
 */
export function calculateScale(input: ScaleCalculationInput): ScaleCalculationResult {
  const { mode, n1, n2 } = input;
  if (!Number.isFinite(n1) || n1 <= 0 || (n2 !== undefined && (!Number.isFinite(n2) || n2 <= 0))) {
    throw new Error("Scale denominators must be finite positive numbers");
  }
  if (mode === "print-percent") {
    if (n2 === undefined) throw new Error("Target scale is required");
    return { mode, value: (n1 / n2) * 100, unit: "percent", n1, n2 };
  }
  const length = input.length;
  const lengthUnit = input.lengthUnit;
  if (length === undefined || !lengthUnit || !Number.isFinite(length) || length <= 0) {
    throw new Error("Length must be a finite positive number");
  }
  const inputMillimeters = toMillimeters(length, lengthUnit);
  let outputMillimeters: number;
  if (mode === "real-to-drawing") {
    outputMillimeters = inputMillimeters / n1;
  } else if (mode === "drawing-to-real") {
    outputMillimeters = inputMillimeters * n1;
  } else {
    if (n2 === undefined) throw new Error("Target scale is required");
    outputMillimeters = (inputMillimeters * n1) / n2;
  }
  const outputUnit = input.outputUnit ?? "mm";
  const value = fromMillimeters(outputMillimeters, outputUnit);
  if (!Number.isFinite(value)) throw new Error("Scale result is not finite");
  return {
    mode,
    value,
    unit: outputUnit,
    inputMillimeters,
    outputMillimeters,
    n1,
    ...(n2 === undefined ? {} : { n2 }),
  };
}

export type CalcOperation = "area" | "volume" | "perimeter";

export interface CalcResult {
  operation: CalcOperation;
  inputs: { name: "length" | "width" | "height"; value: number; unit: LengthUnit }[];
  formula: string;
  steps: string[];
  value: number;
  unit: "м²" | "м³" | "м";
  answer: string;
}

/**
 * One verified-formula calculation with the full working shown. Used by the calculator page
 * and by the AI Architect's calculation tool, so the AI never does arithmetic itself.
 */
export function runCalculation(
  operation: CalcOperation,
  dims: { length: number; width: number; height?: number | undefined },
  unit: LengthUnit,
): CalcResult {
  const u = UNIT_SYMBOL[unit];
  const L = toMeters(dims.length, unit);
  const W = toMeters(dims.width, unit);
  const m = (v: number) => `${formatPrecise(round(v, 4))} м`;
  const steps: string[] = [];
  const inputs: CalcResult["inputs"] = [
    { name: "length", value: dims.length, unit },
    { name: "width", value: dims.width, unit },
  ];
  if (unit !== "m") {
    steps.push(
      `${formatPrecise(dims.length)} ${u} = ${m(L)}`,
      `${formatPrecise(dims.width)} ${u} = ${m(W)}`,
    );
  }
  if (operation === "area") {
    const value = calculateArea(dims.length, dims.width, unit);
    steps.push(`S = ${m(L)} × ${m(W)} = ${formatNumber(value)} м²`);
    return {
      operation,
      inputs,
      formula: "S = a × b",
      steps,
      value: round(value),
      unit: "м²",
      answer: `${formatNumber(value)} м²`,
    };
  }
  if (operation === "perimeter") {
    const value = calculatePerimeter(dims.length, dims.width, unit);
    steps.push(`P = 2 × (${m(L)} + ${m(W)}) = 2 × ${m(L + W)} = ${formatNumber(value)} м`);
    return {
      operation,
      inputs,
      formula: "P = 2 × (a + b)",
      steps,
      value: round(value),
      unit: "м",
      answer: `${formatNumber(value)} м`,
    };
  }
  const h = dims.height ?? 0;
  const H = toMeters(h, unit);
  inputs.push({ name: "height", value: h, unit });
  if (unit !== "m") steps.push(`${formatPrecise(h)} ${u} = ${m(H)}`);
  const area = calculateArea(dims.length, dims.width, unit);
  const value = area * H;
  steps.push(`S = ${m(L)} × ${m(W)} = ${formatNumber(area)} м²`);
  steps.push(`V = ${formatNumber(area)} м² × ${m(H)} = ${formatNumber(value)} м³`);
  return {
    operation,
    inputs,
    formula: "V = a × b × h",
    steps,
    value: round(value),
    unit: "м³",
    answer: `${formatNumber(value)} м³`,
  };
}
