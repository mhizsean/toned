export const TRAINING_GOALS = [
  { id: "build-muscle", label: "Build Muscle", emoji: "💪" },
  { id: "lose-weight", label: "Lose Weight", emoji: "🔥" },
  { id: "tone-up", label: "Tone Up", emoji: "🎯" },
  { id: "general-fitness", label: "General Fitness", emoji: "❤️" },
] as const;

export type TrainingGoalId = (typeof TRAINING_GOALS)[number]["id"];
