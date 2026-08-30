import { EXERCISE_ALIASES } from "../data/exerciseAliases";
import {
  EXERCISE_CATALOGUE,
  ExerciseInfo,
} from "../data/exerciseCatalogue";
import {
  ExerciseCategory,
  EXERCISE_CATEGORIES,
  getCategoryDisplayLabel,
  RepLabel,
  ExerciseType,
} from "../data/exerciseTypes";
import type { CustomExercise } from "../types/customExercise";
import type { LibraryItem } from "../types/library";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { listAllExercises, listExerciseFocuses } from "../api/exercises";
import type { ExerciseFocusesResponse } from "../api/types/exercise";
import { applyFocusMappingResponse } from "./focusMapping";
import { mapApiExercise } from "./mapApiExercise";
import { useProfileStore } from "../store/profileStore";

const CARDIO_EXERCISES = new Set([
  "Mountain Climber",
  "Burpee",
  "Jump Squat",
  "Kettlebell Swing",
  "Jump Rope",
  "Incline Walk",
  "Battle Ropes",
]);

const POSTURE_EXERCISES = new Set([
  "Face Pull",
  "Bird Dog",
  "Dead Bug",
  "Pallof Press (Cable)",
  "Superman Hold",
  "Cat-Cow Stretch",
]);

const TIMED_EXERCISES = new Set([
  "Plank",
  "Side Plank",
  "Vacuum Hold",
  "Superman Hold",
  "Hollow Body Hold",
  "Wall Sit",
  "Child's Pose",
]);

export function slugifyExerciseName(name: string): string {
  return name
    .toLowerCase()
    .replace(/['']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function resolveExerciseName(name: string): string {
  return EXERCISE_ALIASES[name] ?? name;
}

export function inferExerciseType(exercise: ExerciseInfo): ExerciseType {
  if (exercise.exerciseType) return exercise.exerciseType;
  if (exercise.category === "Active Recovery") {
    return exercise.name.startsWith("Foam Roll") ? "mobility" : "stretch";
  }
  if (CARDIO_EXERCISES.has(exercise.name) || exercise.tags?.includes("cardio")) {
    return "cardio";
  }
  return "strength";
}

export function inferTags(exercise: ExerciseInfo): string[] {
  if (exercise.tags?.length) return exercise.tags;
  const tags: string[] = [];
  if (CARDIO_EXERCISES.has(exercise.name)) tags.push("cardio");
  if (POSTURE_EXERCISES.has(exercise.name)) tags.push("posture");
  if (exercise.equipment.includes("Bodyweight")) tags.push("home-friendly");
  if (exercise.category === "Active Recovery") tags.push("recovery");
  return tags;
}

export function enrichExercise(exercise: ExerciseInfo): ExerciseInfo {
  const repLabel = TIMED_EXERCISES.has(exercise.name)
    ? "seconds"
    : exercise.repLabel;

  return {
    ...exercise,
    id: exercise.id ?? slugifyExerciseName(exercise.name),
    exerciseType: inferExerciseType({ ...exercise, repLabel }),
    tags: inferTags(exercise),
    repLabel,
  };
}

const enrichedCatalogue = EXERCISE_CATALOGUE.map(enrichExercise);

const exerciseByName = new Map<string, ExerciseInfo>();
for (const ex of enrichedCatalogue) {
  exerciseByName.set(ex.name, ex);
}
for (const [alias, canonical] of Object.entries(EXERCISE_ALIASES)) {
  const exercise = exerciseByName.get(canonical);
  if (exercise) exerciseByName.set(alias, exercise);
}

const customExerciseByName = new Map<string, ExerciseInfo>();
const remoteByName = new Map<string, ExerciseInfo>();
let remoteLoaded = false;
let remoteLoadPromise: Promise<boolean> | null = null;

function normalizeCatalogueKey(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

const bundledByNormalizedName = new Map<string, ExerciseInfo>();
for (const exercise of enrichedCatalogue) {
  bundledByNormalizedName.set(normalizeCatalogueKey(exercise.name), exercise);
}

function fillCoachingFromBundled(exercise: ExerciseInfo): ExerciseInfo {
  if (exercise.tips.length > 0 && exercise.mistakes.length > 0) {
    return exercise;
  }
  const bundled = bundledByNormalizedName.get(
    normalizeCatalogueKey(exercise.name),
  );
  if (!bundled) return exercise;
  return {
    ...exercise,
    tips: exercise.tips.length > 0 ? exercise.tips : bundled.tips,
    mistakes:
      exercise.mistakes.length > 0 ? exercise.mistakes : bundled.mistakes,
  };
}

export function notesFromSteps(steps: string[] | null | undefined): string {
  return (steps ?? []).map((step) => step.trim()).filter(Boolean).join("\n\n");
}

export function customExerciseToInfo(custom: CustomExercise): ExerciseInfo {
  const notes = (custom.notes ?? "").trim();
  return enrichExercise({
    id: custom.id ?? `custom-${slugifyExerciseName(custom.name)}`,
    name: custom.name.trim(),
    category: custom.category,
    equipment: custom.equipment.trim() || "Custom",
    repLabel: custom.repLabel,
    muscles: [],
    steps: notes ? [notes] : [],
    tips: [],
    mistakes: [],
    isCustom: true,
  });
}

export function syncCustomExercises(customExercises: CustomExercise[]) {
  customExerciseByName.clear();
  for (const custom of customExercises) {
    const info = customExerciseToInfo(custom);
    customExerciseByName.set(info.name, info);
  }
}

export function hasRemoteCatalogue(): boolean {
  return remoteLoaded;
}

export function syncRemoteCatalogue(exercises: ExerciseInfo[]) {
  remoteByName.clear();
  if (exercises.length === 0) {
    remoteLoaded = false;
    return;
  }
  remoteLoaded = true;
  for (const exercise of exercises) {
    const info = enrichExercise(fillCoachingFromBundled(exercise));
    remoteByName.set(info.name, info);
  }
}

const catalogueListeners = new Set<() => void>();

export function subscribeCatalogue(listener: () => void): () => void {
  catalogueListeners.add(listener);
  return () => {
    catalogueListeners.delete(listener);
  };
}

function notifyCatalogueListeners(): void {
  for (const listener of catalogueListeners) listener();
}

const CATALOGUE_CACHE_KEY = "toned_exercise_catalogue_cache";
const CATALOGUE_CACHE_TS_KEY = "toned_exercise_catalogue_ts";
const FOCUS_MAPPING_CACHE_KEY = "toned_exercise_focus_mapping_cache";
const CACHE_MAX_AGE_MS = 24 * 60 * 60 * 1000;

function catalogueScope(): string {
  return (
    useProfileStore.getState().profile?.email?.trim().toLowerCase() || "guest"
  );
}

function cacheKeys(scope = catalogueScope()): { data: string; ts: string } {
  return {
    data: `${CATALOGUE_CACHE_KEY}:${scope}`,
    ts: `${CATALOGUE_CACHE_TS_KEY}:${scope}`,
  };
}

async function loadCachedFocusMapping(): Promise<boolean> {
  try {
    const raw = await AsyncStorage.getItem(FOCUS_MAPPING_CACHE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as ExerciseFocusesResponse;
    if (!parsed?.mapping) return false;
    applyFocusMappingResponse(parsed);
    return true;
  } catch {
    return false;
  }
}

async function persistFocusMappingCache(
  response: ExerciseFocusesResponse,
): Promise<void> {
  try {
    await AsyncStorage.setItem(
      FOCUS_MAPPING_CACHE_KEY,
      JSON.stringify(response),
    );
  } catch {
    // non-critical
  }
}

async function ensureFocusMapping(): Promise<void> {
  try {
    const response = await listExerciseFocuses();
    applyFocusMappingResponse(response);
    void persistFocusMappingCache(response);
  } catch {
    await loadCachedFocusMapping();
  }
}

async function loadCachedCatalogue(): Promise<boolean> {
  try {
    const keys = cacheKeys();
    const [raw, ts] = await Promise.all([
      AsyncStorage.getItem(keys.data),
      AsyncStorage.getItem(keys.ts),
    ]);
    if (!raw) return false;
    const age = ts ? Date.now() - Number(ts) : Infinity;
    if (age > CACHE_MAX_AGE_MS) return false;
    const parsed: ExerciseInfo[] = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return false;
    await loadCachedFocusMapping();
    syncRemoteCatalogue(parsed);
    return true;
  } catch {
    return false;
  }
}

async function persistCatalogueCache(exercises: ExerciseInfo[]): Promise<void> {
  try {
    const keys = cacheKeys();
    await Promise.all([
      AsyncStorage.setItem(keys.data, JSON.stringify(exercises)),
      AsyncStorage.setItem(keys.ts, String(Date.now())),
    ]);
  } catch {
    // non-critical
  }
}

export async function ensureRemoteCatalogue(): Promise<boolean> {
  if (remoteLoaded) {
    refreshCatalogueInBackground();
    return true;
  }
  if (remoteLoadPromise) return remoteLoadPromise;

  remoteLoadPromise = (async () => {
    try {
      const cached = await loadCachedCatalogue();
      if (cached) {
        refreshCatalogueInBackground();
        return true;
      }
      return await fetchAndSyncCatalogue();
    } catch {
      return false;
    } finally {
      remoteLoadPromise = null;
    }
  })();

  return remoteLoadPromise;
}

async function fetchAndSyncCatalogue(): Promise<boolean> {
  try {
    const [items] = await Promise.all([
      listAllExercises(),
      ensureFocusMapping(),
    ]);
    const mapped = items
      .filter((item) => !item.is_custom)
      .map(mapApiExercise);
    if (mapped.length === 0) {
      return remoteLoaded;
    }
    syncRemoteCatalogue(mapped);
    notifyCatalogueListeners();
    void persistCatalogueCache(mapped);
    return remoteLoaded;
  } catch {
    return remoteLoaded;
  }
}

function refreshCatalogueInBackground(): void {
  void fetchAndSyncCatalogue();
}

export async function refreshCatalogueForCurrentUser(): Promise<boolean> {
  remoteLoaded = false;
  return fetchAndSyncCatalogue();
}

export function getCustomExercises(): ExerciseInfo[] {
  return Array.from(customExerciseByName.values());
}

export function findBuiltInExercise(
  name: string | null | undefined,
): ExerciseInfo | undefined {
  if (!name) return undefined;
  return (
    remoteByName.get(name) ??
    exerciseByName.get(name) ??
    exerciseByName.get(resolveExerciseName(name))
  );
}

export function findExercise(name: string | null | undefined): ExerciseInfo | undefined {
  if (!name) return undefined;
  const resolved = resolveExerciseName(name);
  return (
    remoteByName.get(name) ??
    remoteByName.get(resolved) ??
    exerciseByName.get(name) ??
    exerciseByName.get(resolved) ??
    customExerciseByName.get(name) ??
    customExerciseByName.get(resolved)
  );
}

export function getMergedCatalogue(): ExerciseInfo[] {
  const base = remoteLoaded ? Array.from(remoteByName.values()) : [];
  return [...base, ...getCustomExercises()];
}

export function normalizeCustomExerciseName(name: string): string {
  return name.trim().replace(/\s+/g, " ");
}

export function isDuplicateExerciseName(
  name: string,
  ignoreName?: string,
): boolean {
  const normalized = normalizeCustomExerciseName(name);
  if (!normalized) return true;

  const lower = normalized.toLowerCase();
  const ignore = ignoreName
    ? normalizeCustomExerciseName(ignoreName).toLowerCase()
    : "";
  const isIgnored = (exerciseName: string) =>
    Boolean(ignore) && exerciseName.toLowerCase() === ignore;

  if (remoteLoaded) {
    for (const ex of remoteByName.values()) {
      if (!isIgnored(ex.name) && ex.name.toLowerCase() === lower) return true;
    }
  }
  for (const ex of enrichedCatalogue) {
    if (!isIgnored(ex.name) && ex.name.toLowerCase() === lower) return true;
  }
  for (const ex of customExerciseByName.values()) {
    if (!isIgnored(ex.name) && ex.name.toLowerCase() === lower) return true;
  }
  return false;
}

export function getLibraryExercisesForFocuses(
  library: Array<string | { name: string }>,
  focuses: ExerciseCategory[],
): ExerciseInfo[] {
  if (focuses.length === 0) return [];

  const libraryNames = library.map((item) =>
    typeof item === "string" ? item : item.name,
  );
  const librarySet = new Set(libraryNames);
  const includeAll = focuses.includes("Full Body");

  return libraryNames
    .map((name) => findExercise(name))
    .filter(
      (exercise): exercise is ExerciseInfo =>
        !!exercise &&
        librarySet.has(exercise.name) &&
        (includeAll || focuses.includes(exercise.category)),
    );
}

export function getEnrichedCatalogue(): ExerciseInfo[] {
  return enrichedCatalogue;
}

export function groupCatalogueByCategory(
  catalogue: { category: string; name: string }[],
  displayLabels = false,
): Record<string, string[]> {
  const grouped = catalogue.reduce(
    (acc, ex) => {
      const key = displayLabels
        ? getCategoryDisplayLabel(ex.category as ExerciseCategory)
        : ex.category;
      if (!acc[key]) acc[key] = [];
      acc[key].push(ex.name);
      return acc;
    },
    {} as Record<string, string[]>,
  );

  for (const key of Object.keys(grouped)) {
    grouped[key].sort();
  }
  return grouped;
}

export function getCatalogueGrouped(
  options: {
    names?: string[];
    displayLabels?: boolean;
    includeCustom?: boolean;
  } = {},
): Record<string, string[]> {
  let catalogue =
    options.includeCustom === false
      ? remoteLoaded
        ? Array.from(remoteByName.values())
        : []
      : getMergedCatalogue();
  if (options.names) {
    const allowed = new Set(options.names.map(resolveExerciseName));
    catalogue = catalogue.filter((ex) => allowed.has(ex.name));
  }

  const grouped = groupCatalogueByCategory(catalogue, options.displayLabels);

  if (!options.displayLabels) {
    const ordered: Record<string, string[]> = {};
    for (const cat of EXERCISE_CATEGORIES) {
      if (grouped[cat]) ordered[cat] = grouped[cat];
    }
    return ordered;
  }

  const ordered: Record<string, string[]> = {};
  for (const cat of EXERCISE_CATEGORIES) {
    const label = getCategoryDisplayLabel(cat);
    if (grouped[label]) ordered[label] = grouped[label];
  }
  return ordered;
}

export function filterCategoriesBySearch(
  categories: Record<string, string[]>,
  search: string,
): Record<string, string[]> {
  if (!search) return categories;

  return Object.fromEntries(
    Object.entries(categories)
      .map(([cat, exs]) => [
        cat,
        exs.filter((e) => e.toLowerCase().includes(search.toLowerCase())),
      ])
      .filter(([, exs]) => exs.length > 0),
  );
}

export type AlphabetGroup = {
  letter: string;
  exercises: ExerciseInfo[];
};

/** Group exercises A–Z by first letter, optionally filtered by name search. */
export function groupExercisesAlphabetically(
  exercises: ExerciseInfo[],
  search = "",
): AlphabetGroup[] {
  const query = search.trim().toLowerCase();
  const filtered = query
    ? exercises.filter((exercise) =>
        exercise.name.toLowerCase().includes(query),
      )
    : exercises;

  const sorted = [...filtered].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
  );

  const groups = new Map<string, ExerciseInfo[]>();
  for (const exercise of sorted) {
    const first = exercise.name.trim().charAt(0).toUpperCase();
    const letter = /^[A-Z]$/.test(first) ? first : "#";
    const list = groups.get(letter);
    if (list) list.push(exercise);
    else groups.set(letter, [exercise]);
  }

  return Array.from(groups.entries()).map(([letter, items]) => ({
    letter,
    exercises: items,
  }));
}

export function isTimedExercise(exercise: ExerciseInfo | undefined): boolean {
  return exercise?.repLabel === "seconds";
}

export function getRepInputPlaceholder(repLabel: RepLabel | undefined): string {
  switch (repLabel) {
    case "seconds":
      return "add time";
    case "per leg":
      return "reps/leg";
    case "per arm":
      return "reps/arm";
    case "per side":
      return "reps/side";
    default:
      return "reps";
  }
}

export function formatRepLabel(repLabel: RepLabel): string {
  switch (repLabel) {
    case "seconds":
      return "Timed";
    case "per leg":
      return "Per leg";
    case "per arm":
      return "Per arm";
    case "per side":
      return "Per side";
    default:
      return "Reps";
  }
}

export function filterPlannedExercisesByFocuses<T extends { name: string }>(
  exercises: T[],
  focuses: ExerciseCategory[],
): T[] {
  if (focuses.length === 0) return [];
  return exercises.filter((ex) => {
    const category = findExercise(ex.name)?.category;
    return category && focuses.includes(category);
  });
}

export function normalizeExerciseNames(names: string[]): string[] {
  const seen = new Set<string>();
  return names
    .map((n) => {
      const resolved = resolveExerciseName(n);
      const exercise = findExercise(resolved);
      return exercise?.name ?? resolved;
    })
    .filter((n) => {
      if (seen.has(n)) return false;
      seen.add(n);
      return true;
    });
}

function findByNormalizedName(name: string): ExerciseInfo | undefined {
  const key = normalizeCatalogueKey(name);
  if (!key) return undefined;
  if (remoteLoaded) {
    for (const exercise of remoteByName.values()) {
      if (normalizeCatalogueKey(exercise.name) === key) return exercise;
    }
  }
  return (
    bundledByNormalizedName.get(key) ??
    customExerciseByName.get(name)
  );
}

function canonicalLibraryName(name: string): string {
  return (
    findExercise(name)?.name ??
    findByNormalizedName(name)?.name ??
    resolveExerciseName(name)
  );
}

function resolvedCatalogueId(name: string, explicitId?: string | null): string | null {
  const exercise = findExercise(name) ?? findByNormalizedName(name);
  const candidate = explicitId?.trim() || exercise?.id || null;
  if (!candidate) return null;
  const slug = slugifyExerciseName(exercise?.name ?? name);
  if (candidate === slug || candidate === `custom-${slug}`) return null;
  return candidate;
}

export function toLibraryItem(name: string, id?: string | null): LibraryItem {
  const canonical = canonicalLibraryName(name);
  return {
    id: resolvedCatalogueId(canonical, id),
    name: canonical,
  };
}
export function normalizeLibraryItems(raw: unknown): LibraryItem[] {
  if (!Array.isArray(raw)) return [];

  const byName = new Map<string, LibraryItem>();
  for (const entry of raw) {
    let name = "";
    let id: string | null = null;
    if (typeof entry === "string") {
      name = entry;
    } else if (entry && typeof entry === "object" && "name" in entry) {
      const record = entry as { id?: unknown; name?: unknown };
      name = typeof record.name === "string" ? record.name : "";
      id = typeof record.id === "string" && record.id.trim() ? record.id : null;
    }
    if (!name.trim()) continue;

    const canonical = canonicalLibraryName(name);
    const existing = byName.get(canonical);
    const resolvedId =
      resolvedCatalogueId(canonical, id) ?? existing?.id ?? null;
    byName.set(canonical, { id: resolvedId, name: canonical });
  }
  return Array.from(byName.values());
}

export function migrateCustomExercises(raw: unknown): CustomExercise[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((entry) => {
    if (!entry || typeof entry !== "object" || !("name" in entry)) return [];
    const record = entry as Partial<CustomExercise>;
    const name =
      typeof record.name === "string"
        ? normalizeCustomExerciseName(record.name)
        : "";
    if (!name) return [];
    return [
      {
        id:
          typeof record.id === "string" && record.id.trim() ? record.id : null,
        name,
        category: record.category ?? "Full Body",
        equipment:
          typeof record.equipment === "string" && record.equipment.trim()
            ? record.equipment
            : "Custom",
        repLabel: record.repLabel ?? "reps",
        notes: typeof record.notes === "string" ? record.notes : "",
      },
    ];
  });
}

export type ExerciseTagId = "cardio" | "posture" | "home-friendly" | "recovery";

export const LIBRARY_FILTER_TAGS: { id: ExerciseTagId; label: string }[] = [
  { id: "home-friendly", label: "Home" },
  { id: "cardio", label: "Cardio" },
  { id: "posture", label: "Posture" },
  { id: "recovery", label: "Recovery" },
];

export function getExerciseTagLabel(tagId: string): string {
  return LIBRARY_FILTER_TAGS.find((t) => t.id === tagId)?.label ?? tagId;
}

export function filterLibraryByTag(
  names: string[],
  tag: ExerciseTagId | null,
): string[] {
  if (!tag) return names;
  return names.filter((name) => findExercise(name)?.tags?.includes(tag));
}

/** Tags that appear on at least one exercise in the given library list. */
export function getActiveLibraryTags(names: string[]): ExerciseTagId[] {
  const found = new Set<string>();
  for (const name of names) {
    findExercise(name)?.tags?.forEach((t) => found.add(t));
  }
  return LIBRARY_FILTER_TAGS.filter((t) => found.has(t.id)).map((t) => t.id);
}
