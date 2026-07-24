/** Soft pastel swatches for template emoji tiles. */
export const TEMPLATE_PASTELS = [
  "#E0F2FE", // blue
  "#DCFCE7", // mint
  "#FEF9C3", // yellow
  "#FFEDD5", // peach
  "#FCE7F3", // pink
  "#F3E8FF", // lavender
] as const;

/** Stable “random” pastel from an id so the same template keeps its color. */
export function pastelForId(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return TEMPLATE_PASTELS[hash % TEMPLATE_PASTELS.length];
}
