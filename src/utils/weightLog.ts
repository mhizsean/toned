import { WeightUnit } from "../types/profile";

export const WEIGHT_LOG_KEY = "toned_weight_log";

export type WeighIn = {
  date: string;
  weightKg: number;
};

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function weightToKg(value: number, unit: WeightUnit): number {
  if (!Number.isFinite(value)) return NaN;
  return unit === "lbs" ? value / 2.20462 : value;
}

export function kgToDisplay(weightKg: number, unit: WeightUnit): number {
  if (!Number.isFinite(weightKg)) return NaN;
  return round1(unit === "lbs" ? weightKg * 2.20462 : weightKg);
}

export function formatWeighIn(weightKg: number, unit: WeightUnit): string {
  const n = kgToDisplay(weightKg, unit);
  if (!Number.isFinite(n)) return "—";
  return `${n}${unit}`;
}

export function formatWeightDelta(
  fromKg: number,
  toKg: number,
  unit: WeightUnit,
): string | null {
  const delta = kgToDisplay(toKg, unit) - kgToDisplay(fromKg, unit);
  if (!Number.isFinite(delta) || Math.abs(delta) < 0.05) return null;
  const sign = delta > 0 ? "+" : "−";
  return `${sign}${Math.abs(round1(delta))}${unit}`;
}

export function parseWeighIns(raw: unknown): WeighIn[] {
  if (!Array.isArray(raw)) return [];
  const byDate = new Map<string, WeighIn>();
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const date = (item as WeighIn).date;
    const weightKg = Number((item as WeighIn).weightKg);
    if (typeof date !== "string" || !DAY_KEY.test(date)) continue;
    if (!Number.isFinite(weightKg) || weightKg <= 0) continue;
    byDate.set(date, { date, weightKg: round1(weightKg) });
  }
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/** First weigh-in from the current profile weight when the log is still empty. */
export function maybeSeedWeighIn(
  entries: WeighIn[],
  profileWeight: string,
  unit: WeightUnit,
  dayKey: string,
): WeighIn | null {
  if (entries.length > 0) return null;
  const n = Number(profileWeight);
  if (!Number.isFinite(n) || n <= 0) return null;
  const weightKg = round1(weightToKg(n, unit));
  if (!Number.isFinite(weightKg) || weightKg <= 0) return null;
  return { date: dayKey, weightKg };
}

export function upsertWeighInList(
  entries: WeighIn[],
  date: string,
  weightKg: number,
): WeighIn[] {
  if (!DAY_KEY.test(date)) return entries;
  if (!Number.isFinite(weightKg) || weightKg <= 0) return entries;
  return parseWeighIns([
    ...entries.filter((entry) => entry.date !== date),
    { date, weightKg: round1(weightKg) },
  ]);
}
