import { apiRequest } from "./client";
import type {
  ApiDaySchedule,
  ScheduleReplaceRequest,
  ScheduleResponse,
} from "./types/schedule";

export async function getSchedule(): Promise<ScheduleResponse> {
  return apiRequest<ScheduleResponse>("/schedule");
}

export async function replaceSchedule(
  body: ScheduleReplaceRequest,
): Promise<ScheduleResponse> {
  return apiRequest<ScheduleResponse>("/schedule", {
    method: "PUT",
    body,
  });
}

export async function upsertDaySchedule(
  day: string,
  body: ApiDaySchedule,
): Promise<ScheduleResponse> {
  return apiRequest<ScheduleResponse>(`/schedule/${day}`, {
    method: "PUT",
    body,
  });
}

export async function clearDaySchedule(day: string): Promise<ScheduleResponse> {
  return apiRequest<ScheduleResponse>(`/schedule/${day}`, {
    method: "DELETE",
  });
}
