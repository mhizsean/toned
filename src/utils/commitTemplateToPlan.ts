import { addTemplateToPlan } from "../api/templates";
import type { AddToPlanMode, PlanWeekday } from "../api/types/templates";
import type { SessionTemplate } from "../data/sessionTemplates";
import { useProfileStore } from "../store/profileStore";
import { useSessionTemplateStore } from "../store/sessionTemplateStore";
import { useWorkoutStore } from "../store/workoutStore";
import {
  dayScheduleFromTemplate,
  type PlanDayType,
} from "./addTemplateToPlan";

export async function commitTemplateToPlan(options: {
  template: SessionTemplate;
  day: PlanWeekday;
  mode: AddToPlanMode;
  dayType: PlanDayType;
}): Promise<string> {
  const { template, day, mode, dayType } = options;

  if (useProfileStore.getState().isSignedIn) {
    const apiId =
      useSessionTemplateStore.getState().cloudIds[template.id] ?? template.id;
    const result = await addTemplateToPlan(apiId, {
      day,
      mode,
      day_type: dayType,
    });
    await useWorkoutStore.getState().applyCloudSchedule(result.schedule);
    return result.message;
  }

  const existing = useWorkoutStore.getState().weeklySchedule[day];
  await useWorkoutStore.getState().saveDaySchedule(
    day,
    dayScheduleFromTemplate({
      template,
      existing,
      mode,
      dayType,
    }),
  );
  return `Added to ${day} (${mode})`;
}
