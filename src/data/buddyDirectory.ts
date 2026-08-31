import type { BuddyDirectoryUser } from "../types/buddy";

export const MOCK_BUDDY_USERS: BuddyDirectoryUser[] = [
  {
    id: "dave",
    name: "Dave",
    username: "davefitness",
    email: "dave@example.com",
    goals: ["build-muscle"],
    experience: "intermediate",
    frequency: "5-6x",
  },
  {
    id: "rita",
    name: "Rita",
    username: "rita",
    email: "rita@example.com",
    goals: ["tone-up"],
    experience: "beginner",
    frequency: "3-4x",
  },
  {
    id: "alex",
    name: "Alex",
    username: "alex",
    email: "alex@example.com",
    goals: ["general-fitness"],
    experience: "intermediate",
    frequency: "3-4x",
    invitedYou: true,
  },
];
