import type { ComponentProps } from "react";
import { Ionicons } from "@expo/vector-icons";
import type { NotificationKind } from "./constants";

type IconName = ComponentProps<typeof Ionicons>["name"];

export const NOTIFICATION_SETTING_ROWS: {
  kind: NotificationKind;
  icon: IconName;
  title: string;
  subtitle: string;
  testID: string;
}[] = [
  {
    kind: "endOfDay",
    icon: "moon-outline",
    title: "End of day",
    subtitle: "If you haven’t trained by 7:30pm",
    testID: "settings-notify-end-of-day",
  },
  {
    kind: "sessionInactivity",
    icon: "timer-outline",
    title: "Idle session",
    subtitle: "15 min with no set logged, or 30 min while paused",
    testID: "settings-notify-idle-session",
  },
  {
    kind: "restComplete",
    icon: "hourglass-outline",
    title: "Rest timer",
    subtitle: "When rest ends in the background",
    testID: "settings-notify-rest",
  },
  {
    kind: "morningPlan",
    icon: "sunny-outline",
    title: "Morning plan",
    subtitle: "8am if today has a workout set up",
    testID: "settings-notify-morning",
  },
  {
    kind: "streakAtRisk",
    icon: "flame-outline",
    title: "Streak at risk",
    subtitle: "Morning after a missed workout day",
    testID: "settings-notify-streak",
  },
  {
    kind: "weeklyPlan",
    icon: "calendar-outline",
    title: "Weekly plan",
    subtitle: "Sunday night if the week has no days set",
    testID: "settings-notify-weekly",
  },
];

export const BUDDY_NOTIFICATION_SETTING_ROWS: {
  kind: NotificationKind;
  icon: IconName;
  title: string;
  subtitle: string;
  testID: string;
}[] = [
  {
    kind: "buddyCompleted",
    icon: "checkmark-circle-outline",
    title: "Buddy finished",
    subtitle: "When they complete their first workout today",
    testID: "settings-notify-buddy-completed",
  },
  {
    kind: "buddyStarted",
    icon: "play-outline",
    title: "Buddy started",
    subtitle: "When they begin a workout (off until you opt in)",
    testID: "settings-notify-buddy-started",
  },
  {
    kind: "buddyNudge",
    icon: "flash-outline",
    title: "Nudge received",
    subtitle: "When your buddy nudges you to train",
    testID: "settings-notify-buddy-nudge",
  },
  {
    kind: "buddyReacted",
    icon: "happy-outline",
    title: "Buddy reacted",
    subtitle: "When they react to a record (off until you opt in)",
    testID: "settings-notify-buddy-reacted",
  },
];
