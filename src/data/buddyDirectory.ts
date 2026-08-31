import type { BuddyDirectoryUser } from "../types/buddy";

/** Local stand-ins until buddy search hits the API. */
export const MOCK_BUDDY_USERS: BuddyDirectoryUser[] = [
  {
    id: "dave",
    name: "Dave",
    username: "davefitness",
    email: "dave@example.com",
    primaryGoal: "Build Muscle",
    experience: "Intermediate",
    frequency: "5–6x per week",
  },
  {
    id: "rita",
    name: "Rita",
    username: "rita",
    email: "rita@example.com",
    primaryGoal: "Tone Up",
    experience: "Beginner",
    frequency: "3–4x per week",
  },
  {
    id: "alex",
    name: "Alex",
    username: "alex",
    email: "alex@example.com",
    primaryGoal: "General Fitness",
    experience: "Intermediate",
    frequency: "3–4x per week",
    invitedYou: true,
  },
];
