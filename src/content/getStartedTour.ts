export type GetStartedTourRoute =
  | "/"
  | "/plan"
  | "/sessions"
  | "/buddy";

export type GetStartedTourStep = {
  id: string;
  icon: "home" | "calendar-outline" | "flash-outline" | "people-outline" | "checkmark-circle-outline";
  title: string;
  body: string;
  actionLabel?: string;
  route?: GetStartedTourRoute;
};

export const GET_STARTED_TOUR_STEPS: GetStartedTourStep[] = [
  {
    id: "home",
    icon: "home",
    title: "Home is today's workout",
    body: "See today's plan, your streak, and start or resume a session from here.",
    actionLabel: "Open Home",
    route: "/",
  },
  {
    id: "plan",
    icon: "calendar-outline",
    title: "Plan the week",
    body: "Save the exercises you use, then set each day as gym, home, or rest.",
    actionLabel: "Open Plan",
    route: "/plan",
  },
  {
    id: "sessions",
    icon: "flash-outline",
    title: "Reuse a session",
    body: "Sessions holds templates you can start now or add to a plan day.",
    actionLabel: "Open Sessions",
    route: "/sessions",
  },
  {
    id: "buddy",
    icon: "people-outline",
    title: "Train with one buddy",
    body: "Sign in to invite one person. See today's plan, send a nudge, and compare the week.",
    actionLabel: "Open Buddy",
    route: "/buddy",
  },
  {
    id: "ready",
    icon: "checkmark-circle-outline",
    title: "You're ready",
    body: "Use Toned on this phone without an account. Sign in later if you want sync, a username, and a buddy.",
  },
];
