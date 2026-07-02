export const WEIGHT_INCREMENT_KG = 2.5;
export const MAX_PRESET_WEIGHT_KG = 200;

export function buildPresetWeights(
  increment = WEIGHT_INCREMENT_KG,
  max = MAX_PRESET_WEIGHT_KG,
): number[] {
  const weights: number[] = [];
  for (let kg = 0; kg <= max + increment / 2; kg += increment) {
    weights.push(Math.round(kg * 10) / 10);
  }
  return weights;
}

export const PRESET_WEIGHTS = buildPresetWeights();

export function formatWeightLabel(kg: number): string {
  return Number.isInteger(kg) ? String(kg) : kg.toFixed(1);
}

export function formatWeightPreview(kg: number): string {
  return `${formatWeightLabel(kg)} kg`;
}

export function findPresetWeight(kg: number): number | null {
  const match = PRESET_WEIGHTS.find((value) => value === kg);
  return match ?? null;
}

export function parseWeightString(value: string): number | null {
  if (value === "" || value === ".") return null;
  const parsed = parseFloat(value);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return parsed;
}
