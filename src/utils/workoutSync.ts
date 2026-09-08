import type { WorkoutLogCreate, WorkoutLogRead } from "../api/types/workouts";
import type { Session, WorkoutSet } from "../types";

function coerceSet(set: { weight?: number; reps?: number }): WorkoutSet {
  return {
    weight: Number.isFinite(set.weight) ? Number(set.weight) : 0,
    reps: Number.isFinite(set.reps) ? Number(set.reps) : 0,
  };
}

export function sessionToCreate(session: Session): WorkoutLogCreate {
  return {
    id: session.id,
    client_id: session.id,
    date: session.date,
    elapsed_ms: Math.max(0, Math.round(session.elapsedMs ?? 0)),
    exercises: session.exercises.map((exercise) => ({
      name: exercise.name,
      sets: exercise.sets.map(coerceSet),
    })),
  };
}

export function sessionFromApi(log: WorkoutLogRead): Session {
  return {
    id: log.id,
    date: log.date,
    elapsedMs: log.elapsed_ms ?? 0,
    timerStatus: "stopped",
    exercises: (log.exercises ?? []).map((exercise) => ({
      name: exercise.name,
      sets: (exercise.sets ?? []).map(coerceSet),
    })),
  };
}

export function mergeLocalAndCloudSessions(
  local: Session[],
  cloud: Session[],
): { merged: Session[]; toUpload: Session[] } {
  const byId = new Map<string, Session>();
  for (const session of cloud) {
    byId.set(session.id, session);
  }

  const toUpload: Session[] = [];
  for (const session of local) {
    if (byId.has(session.id)) continue;
    byId.set(session.id, session);
    toUpload.push(session);
  }

  const merged = [...byId.values()].sort(
    (a, b) => Date.parse(b.date) - Date.parse(a.date),
  );
  return { merged, toUpload };
}
