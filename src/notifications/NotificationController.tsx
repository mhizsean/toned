import { useEffect } from "react";
import { AppState, type AppStateStatus } from "react-native";
import { router } from "expo-router";
import { useWorkoutStore } from "../store/workoutStore";
import {
  anyNotificationEnabled,
  getNotificationPrefs,
  subscribeNotificationPrefs,
} from "./preferences";
import {
  addNotificationResponseListener,
  ensureNotificationPermission,
} from "./service";
import {
  syncScheduledReminders,
  syncSessionInactivityReminder,
} from "./sync";

function reminderSnapshot() {
  const state = useWorkoutStore.getState();
  return {
    weeklySchedule: state.weeklySchedule,
    sessions: state.sessions,
    finishedForTodayDate: state.finishedForTodayDate,
  };
}

export default function NotificationController() {
  const weeklySchedule = useWorkoutStore((state) => state.weeklySchedule);
  const sessions = useWorkoutStore((state) => state.sessions);
  const finishedForTodayDate = useWorkoutStore(
    (state) => state.finishedForTodayDate,
  );
  const activeSession = useWorkoutStore((state) => state.activeSession);
  const openSessionSheet = useWorkoutStore((state) => state.openSessionSheet);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const prefs = await getNotificationPrefs();
      if (!anyNotificationEnabled(prefs) || cancelled) return;
      await ensureNotificationPermission();
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return subscribeNotificationPrefs(() => {
      void syncScheduledReminders(reminderSnapshot());
      void syncSessionInactivityReminder(
        useWorkoutStore.getState().activeSession,
      );
    });
  }, []);

  useEffect(() => {
    void syncScheduledReminders({
      weeklySchedule,
      sessions,
      finishedForTodayDate,
    });
  }, [weeklySchedule, sessions, finishedForTodayDate]);

  useEffect(() => {
    void syncSessionInactivityReminder(activeSession);
  }, [activeSession]);

  useEffect(() => {
    const onChange = (next: AppStateStatus) => {
      if (next !== "active") return;
      void syncScheduledReminders(reminderSnapshot());
      void syncSessionInactivityReminder(
        useWorkoutStore.getState().activeSession,
      );
    };
    const sub = AppState.addEventListener("change", onChange);
    return () => sub.remove();
  }, []);

  useEffect(() => {
    const sub = addNotificationResponseListener((type) => {
      if (type === "session-inactivity" || type === "rest") {
        openSessionSheet();
        return;
      }
      if (type === "weekly-plan") {
        router.push("/plan");
      }
    });
    return () => sub.remove();
  }, [openSessionSheet]);

  return null;
}
