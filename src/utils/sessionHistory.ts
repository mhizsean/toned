import { Session } from "../types";
import { findExercise, isTimedExercise } from "./exerciseCatalogue";
import { formatDuration } from "./formatDuration";
import { DATE_LOCALE, formatDate } from "../constants/storage";
import { pluralize } from "./text";
import { isSameCalendarDay } from "./todayWorkout";
import { getTopReps, getTopWeight } from "./formatWorkout";
import { ExerciseCategory, EXERCISE_CATEGORIES } from "../data/exerciseTypes";

export type DayHistoryGroup = {
  dayKey: string;
  date: string;
  sessions: Session[];
};

export type DayWorkoutSummary = {
  exerciseCount: number;
  setCount: number;
  topWeight: number | null;
  topTimedSeconds: number | null;
  allWeighted: boolean;
  allTimed: boolean;
  totalDurationMs: number;
};

export type HistoryRangeFilter = "all" | "week" | "month" | "muscle";

export type HistorySort = "newest" | "oldest";

export type HistoryPeriodSection = {
  id: string;
  title: string;
  days: DayHistoryGroup[];
};

export const HISTORY_RANGE_FILTERS: {
  id: HistoryRangeFilter;
  label: string;
}[] = [
  { id: "all", label: "All Time" },
  { id: "week", label: "This Week" },
  { id: "month", label: "This Month" },
  { id: "muscle", label: "Muscle Group" },
];

export function getCalendarDayKey(dateStr: string): string {
  const d = new Date(dateStr);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function groupSessionsByDay(sessions: Session[]): DayHistoryGroup[] {
  const grouped = new Map<string, Session[]>();

  for (const session of sessions) {
    const dayKey = getCalendarDayKey(session.date);
    const daySessions = grouped.get(dayKey) ?? [];
    daySessions.push(session);
    grouped.set(dayKey, daySessions);
  }

  return Array.from(grouped.entries())
    .map(([dayKey, daySessions]) => ({
      dayKey,
      date: daySessions.reduce((latest, session) =>
        new Date(session.date) > new Date(latest) ? session.date : latest,
      daySessions[0].date),
      sessions: [...daySessions].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
      ),
    }))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

export function getUniqueExerciseNames(sessions: Session[]): string[] {
  const names = new Set<string>();
  for (const session of sessions) {
    for (const exercise of session.exercises) {
      names.add(exercise.name);
    }
  }
  return Array.from(names);
}

function sumSessionDurationMs(sessions: Session[]): number {
  return sessions.reduce((total, session) => {
    const elapsed = session.elapsedMs;
    if (!Number.isFinite(elapsed) || elapsed == null || elapsed <= 0) {
      return total;
    }
    return total + elapsed;
  }, 0);
}

export function getDayWorkoutSummary(sessions: Session[]): DayWorkoutSummary {
  const exerciseNames = new Set<string>();
  let setCount = 0;
  let allWeighted = true;
  let allTimed = true;
  const allSets: { weight: number; reps: number }[] = [];
  const timedSets: { weight: number; reps: number }[] = [];
  const totalDurationMs = sumSessionDurationMs(sessions);

  for (const session of sessions) {
    for (const exercise of session.exercises) {
      if (exercise.sets.length === 0) continue;

      exerciseNames.add(exercise.name);
      const timed = isTimedExercise(findExercise(exercise.name));

      for (const set of exercise.sets) {
        setCount++;
        allSets.push(set);
        if (timed) {
          allWeighted = false;
          timedSets.push(set);
        } else if (set.weight > 0) {
          allTimed = false;
        } else {
          allWeighted = false;
          allTimed = false;
        }
      }
    }
  }

  if (setCount === 0) {
    return {
      exerciseCount: 0,
      setCount: 0,
      topWeight: null,
      topTimedSeconds: null,
      allWeighted: false,
      allTimed: false,
      totalDurationMs,
    };
  }

  return {
    exerciseCount: exerciseNames.size,
    setCount,
    topWeight: getTopWeight(allSets),
    topTimedSeconds: timedSets.length ? getTopReps(timedSets) : null,
    allWeighted,
    allTimed,
    totalDurationMs,
  };
}

export function formatDaySummary(summary: DayWorkoutSummary): string {
  const durationLabel =
    summary.totalDurationMs >= 1000
      ? formatDuration(Math.floor(summary.totalDurationMs / 1000))
      : null;

  let body = "";
  if (summary.setCount > 0) {
    if (
      summary.allWeighted &&
      summary.topWeight != null &&
      summary.topWeight > 0
    ) {
      body = `top ${summary.topWeight}kg`;
    } else if (summary.allTimed && summary.topTimedSeconds != null) {
      body = `top ${formatDuration(summary.topTimedSeconds)}`;
    } else {
      body = `${pluralize(summary.exerciseCount, "exercise")} · ${pluralize(summary.setCount, "set")}`;
    }
  }

  if (durationLabel && body) return `${durationLabel} · ${body}`;
  return durationLabel ?? body;
}

export function formatHistoryDayLabel(
  dateStr: string,
  ref: Date = new Date(),
): string {
  if (isSameCalendarDay(dateStr, ref)) return "TODAY";

  const yesterday = new Date(ref);
  yesterday.setDate(ref.getDate() - 1);
  if (isSameCalendarDay(dateStr, yesterday)) return "YESTERDAY";

  return formatDate(dateStr);
}

/** Card date label, e.g. "WED, 1 JUL" */
export function formatHistoryCardDate(dateStr: string): string {
  return new Date(dateStr)
    .toLocaleDateString(DATE_LOCALE, {
      weekday: "short",
      day: "numeric",
      month: "short",
    })
    .toUpperCase();
}

/** Card duration, e.g. "32 min" */
export function formatHistoryMinutes(totalMs: number): string | null {
  if (!Number.isFinite(totalMs) || totalMs < 1000) return null;
  const minutes = Math.max(1, Math.round(totalMs / 60000));
  return `${minutes} min`;
}

export function formatHistoryCardMeta(summary: DayWorkoutSummary): string {
  if (summary.setCount === 0) return "No sets logged";
  if (summary.allTimed && summary.exerciseCount > 0) {
    return `${pluralize(summary.exerciseCount, "exercise")} · Steady state`;
  }
  return `${pluralize(summary.exerciseCount, "exercise")} · ${pluralize(summary.setCount, "set")}`;
}

export function getDayWorkoutTitle(sessions: Session[]): string {
  const counts = new Map<string, number>();

  for (const session of sessions) {
    for (const exercise of session.exercises) {
      if (exercise.sets.length === 0) continue;
      const category = findExercise(exercise.name)?.category ?? "Full Body";
      counts.set(category, (counts.get(category) ?? 0) + 1);
    }
  }

  if (counts.size === 0) return "WORKOUT";

  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const [primary, secondary] = ranked;
  if (secondary && secondary[1] >= Math.max(1, primary[1] * 0.5)) {
    return `${primary[0]} & ${secondary[0]}`.toUpperCase();
  }
  return primary[0].toUpperCase();
}

export function dayHasCategory(
  day: DayHistoryGroup,
  category: ExerciseCategory,
): boolean {
  return day.sessions.some((session) =>
    session.exercises.some((exercise) => {
      if (exercise.sets.length === 0) return false;
      return findExercise(exercise.name)?.category === category;
    }),
  );
}

export function getHistoryCategories(
  days: DayHistoryGroup[],
): ExerciseCategory[] {
  const present = new Set<ExerciseCategory>();
  for (const day of days) {
    for (const session of day.sessions) {
      for (const exercise of session.exercises) {
        if (exercise.sets.length === 0) continue;
        const category = findExercise(exercise.name)?.category;
        if (category) present.add(category);
      }
    }
  }
  return EXERCISE_CATEGORIES.filter((category) => present.has(category));
}

function startOfWeek(ref: Date): Date {
  const d = new Date(ref);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day; // Monday start
  d.setDate(d.getDate() + diff);
  return d;
}

function startOfMonth(ref: Date): Date {
  return new Date(ref.getFullYear(), ref.getMonth(), 1);
}

export function filterHistoryDays(
  days: DayHistoryGroup[],
  range: HistoryRangeFilter,
  options: {
    category?: ExerciseCategory | null;
    ref?: Date;
  } = {},
): DayHistoryGroup[] {
  const ref = options.ref ?? new Date();
  let filtered = days;

  if (range === "week") {
    const weekStart = startOfWeek(ref);
    filtered = filtered.filter((day) => new Date(day.date) >= weekStart);
  } else if (range === "month") {
    const monthStart = startOfMonth(ref);
    filtered = filtered.filter((day) => new Date(day.date) >= monthStart);
  } else if (range === "muscle" && options.category) {
    filtered = filtered.filter((day) => dayHasCategory(day, options.category!));
  }

  return filtered;
}

export function sortHistoryDays(
  days: DayHistoryGroup[],
  sort: HistorySort,
): DayHistoryGroup[] {
  const sorted = [...days].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );
  return sort === "oldest" ? sorted.reverse() : sorted;
}

export function groupHistoryByPeriod(
  days: DayHistoryGroup[],
  ref: Date = new Date(),
): HistoryPeriodSection[] {
  const weekStart = startOfWeek(ref);
  const lastWeekStart = new Date(weekStart);
  lastWeekStart.setDate(weekStart.getDate() - 7);
  const monthStart = startOfMonth(ref);

  const sections: HistoryPeriodSection[] = [
    { id: "this-week", title: "THIS WEEK", days: [] },
    { id: "last-week", title: "LAST WEEK", days: [] },
    { id: "this-month", title: "THIS MONTH", days: [] },
    { id: "earlier", title: "EARLIER", days: [] },
  ];

  for (const day of days) {
    const date = new Date(day.date);
    if (date >= weekStart) {
      sections[0].days.push(day);
    } else if (date >= lastWeekStart) {
      sections[1].days.push(day);
    } else if (date >= monthStart) {
      sections[2].days.push(day);
    } else {
      sections[3].days.push(day);
    }
  }

  return sections.filter((section) => section.days.length > 0);
}
