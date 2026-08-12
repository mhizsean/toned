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

export function convertHeight(
  value: string,
  from: HeightUnit,
  to: HeightUnit,
): string {
  if (!value.trim() || from === to) return value;
  const n = Number(value);
  if (!Number.isFinite(n)) return value;
  if (from === "cm" && to === "ft") return round1(n / 30.48);
  return round1(n * 30.48);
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
