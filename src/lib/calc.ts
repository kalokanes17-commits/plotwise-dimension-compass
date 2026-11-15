export type LengthUnit = "m" | "cm";

/** Largest accepted dimension, in meters. */
export const MAX_METERS = 10_000;

export type MeasurementError = "required" | "invalid" | "nonPositive" | "tooLarge";
export type ParseResult = { ok: true; value: number } | { ok: false; error: MeasurementError };

const NUMBER_PATTERN = /^\d+(?:\.\d+)?$/;

export function toMeters(value: number, unit: LengthUnit) {
  return unit === "cm" ? value / 100 : value;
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

export function formatNumber(value: number) {
  return formatter.format(round(value));
}
