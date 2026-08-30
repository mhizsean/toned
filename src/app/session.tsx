import { useEffect } from "react";
import { router } from "expo-router";
import { useWorkoutStore } from "../store/workoutStore";

/** Deep-link stub: live sessions now open as a sheet over the tabs. */
export default function SessionScreen() {
  const activeSession = useWorkoutStore((state) => state.activeSession);
  const openSessionSheet = useWorkoutStore((state) => state.openSessionSheet);

  useEffect(() => {
    if (activeSession) {
      openSessionSheet();
    }
    router.replace("/");
  }, [activeSession, openSessionSheet]);

  return null;
}
