import { HeightUnit, WeightUnit } from "../types/profile";

/** Allow digits and one decimal point. */
export function sanitizeMetricInput(value: string, maxLength = 6): string {
  const cleaned = value.replace(/[^\d.]/g, "");
  const [whole, ...rest] = cleaned.split(".");
  if (rest.length === 0) return whole.slice(0, maxLength);
  return `${whole.slice(0, maxLength)}.${rest.join("").slice(0, 2)}`;
}

function round1(n: number): string {
  return (Math.round(n * 10) / 10).toString();
}

function normalizeImperialChars(value: string): string {
  return value
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\./g, "'");
}

function clampInchesDigits(raw: string): string {
  if (!raw) return "";
  if (raw.length === 1) return raw;
  const n = Number.parseInt(raw.slice(0, 2), 10);
  if (!Number.isFinite(n)) return "";
  return String(Math.min(11, n));
}

/** Store imperial height as 5'8 so users can type 5'8, 5.8, or 58. */
export function sanitizeImperialHeight(value: string): string {
  const normalized = normalizeImperialChars(value).replace(/[^\d']/g, "");
  const hadSeparator = normalized.includes("'");
  const digits = normalized.replace(/'/g, "");
  if (!digits) return hadSeparator ? "" : "";

  const feet = digits.slice(0, 1);
  if (!hadSeparator && digits.length === 1) return feet;

  const inchDigits = hadSeparator
    ? (normalized.split("'")[1] ?? "").replace(/\D/g, "")
    : digits.slice(1);
  const inches = clampInchesDigits(inchDigits);
  if (!inches && (hadSeparator || normalized.endsWith("'"))) return `${feet}'`;
  return `${feet}'${inches}`;
}

export function sanitizeHeightInput(value: string, unit: HeightUnit): string {
  if (unit === "ft") return sanitizeImperialHeight(value);
  return sanitizeMetricInput(value);
}

function parseImperialToInches(value: string): number | null {
  const normalized = normalizeImperialChars(value).replace(/["\s]/g, "").trim();
  if (!normalized) return null;

  if (normalized.includes("'")) {
    const [feetPart, inchesPart = "0"] = normalized.split("'");
    const feet = Number(feetPart);
    const inches = Number(inchesPart || "0");
    if (!Number.isFinite(feet) || !Number.isFinite(inches)) return null;
    return feet * 12 + inches;
  }

  const n = Number(normalized);
  if (!Number.isFinite(n)) return null;
  // Legacy decimal feet (5.7) still convert.
  return n * 12;
}

export function formatImperialHeight(totalInches: number): string {
  const rounded = Math.max(0, Math.round(totalInches));
  const feet = Math.floor(rounded / 12);
  const inches = rounded % 12;
  return `${feet}'${inches}`;
}

export function convertHeight(
  value: string,
  from: HeightUnit,
  to: HeightUnit,
): string {
  if (!value.trim() || from === to) {
    if (from === "ft" && to === "ft") return sanitizeImperialHeight(value);
    return value;
  }

  if (from === "cm") {
    const cm = Number(value);
    if (!Number.isFinite(cm)) return value;
    return formatImperialHeight(cm / 2.54);
  }

  const inches = parseImperialToInches(value);
  if (inches == null) return value;
  return round1(inches * 2.54);
}

export function convertWeight(
  value: string,
  from: WeightUnit,
  to: WeightUnit,
): string {
  if (!value.trim() || from === to) return value;
  const n = Number(value);
  if (!Number.isFinite(n)) return value;
  if (from === "kg" && to === "lbs") return round1(n * 2.20462);
  return round1(n / 2.20462);
}
