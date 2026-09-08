import { parseFocusCategory } from "../data/exerciseTypes";
import type { ExerciseCategory } from "../data/exerciseTypes";
import type { SessionTemplate } from "../data/sessionTemplates";
import type { DaySchedule, DayType } from "../types";
import type { AddToPlanMode } from "../api/types/templates";
import { exerciseNamesFromTemplate } from "./daySetupTemplates";

export type PlanDayType = Exclude<DayType, "rest">;

function withTemplateFocus(
  focuses: ExerciseCategory[],
  templateFocus: ExerciseCategory | null,
  append: boolean,
): ExerciseCategory[] {
  const next = [...focuses];
  if (templateFocus && !next.includes(templateFocus)) {
    if (append || next.length === 0) next.push(templateFocus);
  }
  if (next.length === 0) return ["Full Body"];
  return next;
}

/** Copy a template onto a weekday the same way POST /templates/{id}/add-to-plan does. */
export function dayScheduleFromTemplate(options: {
  template: SessionTemplate;
  existing?: DaySchedule;
  mode: AddToPlanMode;
  dayType: PlanDayType;
}): DaySchedule {
  const { template, existing, mode, dayType } = options;
  const planned = exerciseNamesFromTemplate(template).map((name) => ({ name }));
  const templateFocus = parseFocusCategory(template.focus);

  if (mode === "replace" || !existing) {
    const currentFocuses =
      existing && existing.focuses.length > 0 ? [...existing.focuses] : [];
    return {
      type: !existing || mode === "replace" ? dayType : existing.type,
      focuses: withTemplateFocus(currentFocuses, templateFocus, false),
      exercises: planned,
    };
  }

  const merged = [...existing.exercises];
  const seen = new Set(
    merged.map((exercise) => `${(exercise.id ?? "").toLowerCase()}|${exercise.name.toLowerCase()}`),
  );
  for (const exercise of planned) {
    const key = `|${exercise.name.toLowerCase()}`;
    const already = [...seen].some((item) => item.endsWith(key));
    if (already) continue;
    merged.push(exercise);
    seen.add(key);
  }

  return {
    type: existing.type === "rest" ? dayType : existing.type,
    focuses: withTemplateFocus(existing.focuses, templateFocus, true),
    exercises: merged,
  };
}
