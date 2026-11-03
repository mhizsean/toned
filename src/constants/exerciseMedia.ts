/**
 * Gym Visual GIFs stay off until media is licensed or replaced.
 * Flip to true to restore dataset images in the session card and exercise sheet.
 */
export const SHOW_EXERCISE_MEDIA = false as boolean;

/** Pinned exercises-dataset media (180×180, © Gym visual). Keep in sync with Toned-backend/data/exercises_dataset.sha when the snapshot moves. */
export const EXERCISE_MEDIA_BASE =
  "https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/";

export const EXERCISE_MEDIA_ATTRIBUTION =
  "© Gym visual — https://gymvisual.com/";

export function resolveExerciseMediaUrl(
  path: string | null | undefined,
): string | undefined {
  if (!path) return undefined;
  const value = path.trim();
  if (!value) return undefined;
  if (/^https?:\/\//i.test(value)) return value;
  return `${EXERCISE_MEDIA_BASE}${value.replace(/^\//, "")}`;
}

export function extraString(
  extra: Record<string, unknown> | null | undefined,
  ...keys: string[]
): string | undefined {
  if (!extra) return undefined;
  for (const key of keys) {
    const value = extra[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return undefined;
}
