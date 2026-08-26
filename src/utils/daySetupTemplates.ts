import { parseFocusCategory } from "../data/exerciseTypes";
import type { ExerciseCategory } from "../data/exerciseTypes";
import type { SessionTemplate } from "../data/sessionTemplates";
import { findExercise, resolveExerciseName } from "./exerciseCatalogue";

export function templateMatchesDayFocuses(
  template: SessionTemplate,
  dayFocuses: ExerciseCategory[],
): boolean {
  if (dayFocuses.length === 0) return false;
  if (dayFocuses.includes("Full Body")) return true;
  const category = parseFocusCategory(template.focus);
  if (category === "Full Body") return true;
  return category != null && dayFocuses.includes(category);
}

export function groupTemplatesForDaySetup(
  templates: SessionTemplate[],
  dayFocuses: ExerciseCategory[],
): { matching: SessionTemplate[]; other: SessionTemplate[] } {
  const matching: SessionTemplate[] = [];
  const other: SessionTemplate[] = [];
  for (const template of templates) {
    if (templateMatchesDayFocuses(template, dayFocuses)) {
      matching.push(template);
    } else {
      other.push(template);
    }
  }
  return { matching, other };
}

export function exerciseNamesFromTemplate(template: SessionTemplate): string[] {
  const seen = new Set<string>();
  const names: string[] = [];
  for (const exercise of template.exercises) {
    const name =
      findExercise(exercise.name)?.name ?? resolveExerciseName(exercise.name);
    if (seen.has(name)) continue;
    seen.add(name);
    names.push(name);
  }
  return names;
}
