import type {
  ExerciseFocusesResponse,
  FocusRuleMapping,
} from "../api/types/exercise";
import type { ExerciseCategory } from "../data/exerciseTypes";
import { EXERCISE_CATEGORIES } from "../data/exerciseTypes";

const DEFAULT_FOCUS_MAPPING: Record<string, FocusRuleMapping> = {
  "Glutes & Legs": {
    body_parts: ["upper legs", "lower legs"],
    match_stretch_names: false,
  },
  "Upper Body": {
    body_parts: ["chest", "back", "shoulders", "upper arms", "lower arms"],
    match_stretch_names: false,
  },
  "Core & Posture": {
    body_parts: ["waist", "neck"],
    match_stretch_names: false,
  },
  "Full Body": {
    body_parts: null,
    match_stretch_names: false,
  },
  "Active Recovery": {
    body_parts: ["cardio"],
    match_stretch_names: true,
  },
};

let focusMapping: Record<string, FocusRuleMapping> = {
  ...DEFAULT_FOCUS_MAPPING,
};
let bodyPartToFocus: Record<string, ExerciseCategory> = buildBodyPartMap(
  focusMapping,
);
let stretchFocus: ExerciseCategory = "Active Recovery";
let remoteFocusesLoaded = false;

function isExerciseCategory(value: string): value is ExerciseCategory {
  return (EXERCISE_CATEGORIES as readonly string[]).includes(value);
}

function buildBodyPartMap(
  mapping: Record<string, FocusRuleMapping>,
): Record<string, ExerciseCategory> {
  const next: Record<string, ExerciseCategory> = {};
  for (const [focus, rule] of Object.entries(mapping)) {
    if (!isExerciseCategory(focus) || !rule.body_parts) continue;
    for (const part of rule.body_parts) {
      next[part.trim().toLowerCase()] = focus;
    }
  }
  return next;
}

function resolveStretchFocus(
  mapping: Record<string, FocusRuleMapping>,
): ExerciseCategory {
  for (const [focus, rule] of Object.entries(mapping)) {
    if (rule.match_stretch_names && isExerciseCategory(focus)) {
      return focus;
    }
  }
  return "Active Recovery";
}

/** Apply GET /exercises/focuses payload (or cached copy). */
export function applyFocusMappingResponse(
  response: ExerciseFocusesResponse,
): void {
  if (!response?.mapping || typeof response.mapping !== "object") return;
  focusMapping = { ...DEFAULT_FOCUS_MAPPING, ...response.mapping };
  bodyPartToFocus = buildBodyPartMap(focusMapping);
  stretchFocus = resolveStretchFocus(focusMapping);
  remoteFocusesLoaded = true;
}

export function resetFocusMappingForTests(): void {
  focusMapping = { ...DEFAULT_FOCUS_MAPPING };
  bodyPartToFocus = buildBodyPartMap(focusMapping);
  stretchFocus = resolveStretchFocus(focusMapping);
  remoteFocusesLoaded = false;
}

export function isRemoteFocusMappingLoaded(): boolean {
  return remoteFocusesLoaded;
}

export function getFocusMapping(): Record<string, FocusRuleMapping> {
  return focusMapping;
}

export function mapBodyPartToCategory(
  bodyPart: string | null | undefined,
  name: string,
): ExerciseCategory {
  if (name.toLowerCase().includes("stretch")) return stretchFocus;
  const key = (bodyPart ?? "").trim().toLowerCase();
  return bodyPartToFocus[key] ?? "Full Body";
}
