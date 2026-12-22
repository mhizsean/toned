import { useEffect } from "react";
import { AppState, type AppStateStatus } from "react-native";
import { router } from "expo-router";
import { reportBuddyEodNudge } from "../api/buddy";
import { useBuddyStore } from "../store/buddyStore";
import { useProfileStore } from "../store/profileStore";
import { useWorkoutStore } from "../store/workoutStore";
import {
  anyNotificationEnabled,
  getNotificationPrefs,
  getNotificationsMaster,
  subscribeNotificationPrefs,
} from "./preferences";
import { clearBuddyPushToken, syncBuddyPushToken } from "./pushToken";
import {
  addNotificationReceivedListener,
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

function localDayKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function reportEndOfDayIfNeeded(type: string | undefined) {
  if (type !== "end-of-day") return;
  if (!useProfileStore.getState().isSignedIn) return;
  void reportBuddyEodNudge(localDayKey()).catch(() => undefined);
}

export default function NotificationController() {
  const weeklySchedule = useWorkoutStore((state) => state.weeklySchedule);
  const sessions = useWorkoutStore((state) => state.sessions);
  const finishedForTodayDate = useWorkoutStore(
    (state) => state.finishedForTodayDate,
  );
  const activeSession = useWorkoutStore((state) => state.activeSession);
  const openSessionSheet = useWorkoutStore((state) => state.openSessionSheet);
  const isSignedIn = useProfileStore((state) => state.isSignedIn);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const [prefs, master] = await Promise.all([
        getNotificationPrefs(),
        getNotificationsMaster(),
      ]);
      if (!master || !anyNotificationEnabled(prefs) || cancelled) return;
      await ensureNotificationPermission();
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const master = await getNotificationsMaster();
      if (cancelled) return;
      if (!isSignedIn || !master) {
        await clearBuddyPushToken();
        return;
      }
      await syncBuddyPushToken();
    })();
    return () => {
      cancelled = true;
    };
  }, [isSignedIn]);

  useEffect(() => {
    return subscribeNotificationPrefs(() => {
      void (async () => {
        const master = await getNotificationsMaster();
        if (!useProfileStore.getState().isSignedIn || !master) {
          await clearBuddyPushToken();
        } else {
          await syncBuddyPushToken();
        }
      })();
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
      if (useProfileStore.getState().isSignedIn) {
        void useBuddyStore.getState().refresh();
      }
    };
    const sub = AppState.addEventListener("change", onChange);
    return () => sub.remove();
  }, []);

  useEffect(() => {
    const received = addNotificationReceivedListener((type) => {
      reportEndOfDayIfNeeded(type);
      if (type === "buddy-nudge" && useProfileStore.getState().isSignedIn) {
        void useBuddyStore.getState().refresh();
      }
    });
    const sub = addNotificationResponseListener((type) => {
      reportEndOfDayIfNeeded(type);
      if (type?.startsWith("buddy-")) {
        router.push("/buddy");
        return;
      }
      if (
        type === "session-inactivity" ||
        type === "session-paused" ||
        type === "rest"
      ) {
        openSessionSheet();
        return;
      }
      if (type === "weekly-plan") {
        router.push("/plan");
      }
    });
    return () => {
      received.remove();
      sub.remove();
    };
  }, [openSessionSheet]);

  return null;
}
