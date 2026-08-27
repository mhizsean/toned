import type { SessionTemplate } from "../data/sessionTemplates";

export const GLUTES_LEGS_WARMUP: SessionTemplate = {
  id: "glutes-legs-warmup",
  title: "Glutes & Legs – Full Warmup",
  emoji: "🍑",
  description:
    "Activate the glutes, open the hips and prepare your legs for heavy lower-body training.",
  focus: "Glutes & Legs",
  category: "pre-workout",
  source: "system",
  durationMin: 10,
  exercises: [
    { name: "Glute Bridge", sets: 2, reps: 12 },
    { name: "Banded Lateral Walk", sets: 2, reps: 12 },
    { name: "Bodyweight Squat", sets: 2, reps: 10 },
    { name: "Leg Swings", sets: 2, reps: 10 },
    { name: "Hip Flexor Stretch", sets: 2, reps: 8 },
  ],
};

export const UPPER_BODY_WARMUP: SessionTemplate = {
  id: "upper-body-warmup",
  title: "Upper Body – Full Warmup",
  emoji: "🙆‍♀️",
  description: "Loosen the shoulders before pressing or pulling.",
  focus: "Upper Body",
  category: "pre-workout",
  source: "system",
  durationMin: 8,
  exercises: [{ name: "Arm Circles", sets: 2, reps: 10 }],
};

export const CORE_ACTIVATION: SessionTemplate = {
  id: "core-activation",
  title: "Core & Posture Activation",
  emoji: "🧘‍♀️",
  description: "Wake up your core before strength training.",
  focus: "Core & Posture",
  category: "pre-workout",
  source: "system",
  durationMin: 8,
  exercises: [{ name: "Dead Bug", sets: 2, reps: 10 }],
};

export const LOWER_BODY_COOLDOWN: SessionTemplate = {
  id: "lower-body-cooldown",
  title: "Lower Body Cooldown",
  emoji: "🧘",
  description: "Release tension after lower-body training.",
  focus: "Glutes & Legs",
  category: "post-workout",
  source: "system",
  durationMin: 7,
  exercises: [{ name: "Standing Quad Stretch", sets: 1, reps: 30 }],
};

export const UPPER_BODY_COOLDOWN: SessionTemplate = {
  id: "upper-body-cooldown",
  title: "Upper Body Cooldown",
  emoji: "🙆",
  description: "Relax the shoulders after an upper-body session.",
  focus: "Upper Body",
  category: "post-workout",
  source: "system",
  durationMin: 7,
  exercises: [{ name: "Cross Body Shoulder Stretch", sets: 1, reps: 30 }],
};

export const FULL_BODY_RECOVERY: SessionTemplate = {
  id: "full-body-recovery",
  title: "Full Body Recovery",
  emoji: "🧘‍♂️",
  description: "A gentle full-body cooldown.",
  focus: "Full Body",
  category: "post-workout",
  source: "system",
  durationMin: 10,
  exercises: [{ name: "Child's Pose", sets: 1, reps: 45 }],
};

export const STEADY_STATE_TREADMILL: SessionTemplate = {
  id: "steady-state-treadmill",
  title: "20-min Steady State Treadmill",
  emoji: "🏃",
  description: "An easy walk at a pace you can talk through.",
  focus: "Cardio",
  category: "cardio",
  source: "system",
  durationMin: 20,
  exercises: [
    {
      name: "Treadmill",
      phase: "Warmup",
      durationMin: 2,
      level: 3,
      effortLabel: "Speed",
      sets: 1,
      reps: 2,
    },
    {
      name: "Treadmill",
      phase: "Steady",
      durationMin: 16,
      level: 4,
      effortLabel: "Speed",
      sets: 1,
      reps: 16,
    },
  ],
};

export const HIIT_BIKE: SessionTemplate = {
  id: "hiit-bike",
  title: "10-min HIIT Bike",
  emoji: "🚴",
  description: "Beginner bike intervals.",
  focus: "Cardio",
  category: "cardio",
  source: "system",
  durationMin: 10,
  exercises: [
    {
      name: "Assault Bike",
      phase: "Warmup",
      durationMin: 2,
      level: 3,
      sets: 1,
      reps: 2,
    },
    {
      name: "Assault Bike",
      phase: "Intervals",
      durationMin: 6,
      level: 6,
      note: "15s pick-up / 45s easy × 6",
      sets: 1,
      reps: 6,
    },
    {
      name: "Assault Bike",
      phase: "Cool down",
      durationMin: 2,
      level: 3,
      sets: 1,
      reps: 2,
    },
  ],
};

export const STAIRMASTER: SessionTemplate = {
  id: "stairmaster",
  title: "20-min Stairmaster",
  emoji: "🪜",
  description: "Easy climbing with a small bump in the middle.",
  focus: "Cardio",
  category: "cardio",
  source: "system",
  durationMin: 20,
  exercises: [
    { name: "Stairmaster", phase: "Warmup", durationMin: 3, level: 3, sets: 1, reps: 3 },
    { name: "Stairmaster", phase: "Work", durationMin: 7, level: 4, sets: 1, reps: 7 },
    { name: "Stairmaster", phase: "Work", durationMin: 3, level: 5, sets: 1, reps: 3 },
    { name: "Stairmaster", phase: "Work", durationMin: 4, level: 4, sets: 1, reps: 4 },
    { name: "Stairmaster", phase: "Cool down", durationMin: 3, level: 3, sets: 1, reps: 3 },
  ],
};

export const TEST_SESSION_TEMPLATES: SessionTemplate[] = [
  GLUTES_LEGS_WARMUP,
  UPPER_BODY_WARMUP,
  CORE_ACTIVATION,
  LOWER_BODY_COOLDOWN,
  UPPER_BODY_COOLDOWN,
  FULL_BODY_RECOVERY,
  STEADY_STATE_TREADMILL,
  HIIT_BIKE,
  STAIRMASTER,
];

export function getTestTemplate(id: string): SessionTemplate | undefined {
  return TEST_SESSION_TEMPLATES.find((template) => template.id === id);
}
