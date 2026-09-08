import { describe, expect, it } from "@jest/globals";
import type { WorkoutLogRead } from "../../api/types/workouts";
import type { Session } from "../../types";
import {
  mergeLocalAndCloudSessions,
  sessionFromApi,
  sessionToCreate,
} from "../workoutSync";

const localSession: Session = {
  id: "local-1",
  date: "2026-09-08T10:00:00.000Z",
  elapsedMs: 15_000,
  timerStatus: "stopped",
  exercises: [{ name: "Push-Up", sets: [{ weight: 0, reps: 12 }] }],
};

function cloudLog(id: string, date: string): WorkoutLogRead {
  return {
    id,
    user_id: "user-1",
    client_id: id,
    date,
    elapsed_ms: 42_000,
    exercises: [{ name: "Squat", sets: [{ weight: 80, reps: 5 }] }],
    created_at: date,
    updated_at: date,
  };
}

describe("workoutSync", () => {
  it("maps a session to a create payload", () => {
    expect(sessionToCreate(localSession)).toEqual({
      id: "local-1",
      client_id: "local-1",
      date: "2026-09-08T10:00:00.000Z",
      elapsed_ms: 15_000,
      exercises: [{ name: "Push-Up", sets: [{ weight: 0, reps: 12 }] }],
    });
  });

  it("maps an API log to a stopped session", () => {
    expect(sessionFromApi(cloudLog("cloud-1", "2026-09-07T12:00:00.000Z"))).toEqual({
      id: "cloud-1",
      date: "2026-09-07T12:00:00.000Z",
      elapsedMs: 42_000,
      timerStatus: "stopped",
      exercises: [{ name: "Squat", sets: [{ weight: 80, reps: 5 }] }],
    });
  });

  it("unions by id and uploads local-only sessions", () => {
    const cloud: Session[] = [
      {
        id: "cloud-1",
        date: "2026-09-09T12:00:00.000Z",
        elapsedMs: 8_000,
        timerStatus: "stopped",
        exercises: [],
      },
      {
        id: "shared-1",
        date: "2026-09-08T08:00:00.000Z",
        elapsedMs: 1_000,
        timerStatus: "stopped",
        exercises: [],
      },
    ];
    const local: Session[] = [
      localSession,
      {
        id: "shared-1",
        date: "2026-09-08T08:00:00.000Z",
        elapsedMs: 9_999,
        timerStatus: "stopped",
        exercises: [{ name: "Local Copy", sets: [] }],
      },
    ];

    const { merged, toUpload } = mergeLocalAndCloudSessions(local, cloud);

    expect(toUpload.map((session) => session.id)).toEqual(["local-1"]);
    expect(merged.map((session) => session.id)).toEqual([
      "cloud-1",
      "local-1",
      "shared-1",
    ]);
    expect(merged.find((session) => session.id === "shared-1")?.elapsedMs).toBe(
      1_000,
    );
  });
});
