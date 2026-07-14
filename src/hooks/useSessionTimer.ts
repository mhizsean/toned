import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { Session } from "../types";
import { getSessionElapsedMs } from "../utils/sessionTimer";

/** Live elapsed seconds for an active/history session timer. */
export function useSessionTimer(session: Session | null | undefined): number {
  const [elapsedMs, setElapsedMs] = useState(() =>
    session ? getSessionElapsedMs(session) : 0,
  );

  useEffect(() => {
    if (!session) {
      setElapsedMs(0);
      return;
    }

    const tick = () => setElapsedMs(getSessionElapsedMs(session));
    tick();

    if (session.timerStatus !== "running") {
      return;
    }

    const interval = setInterval(tick, 1000);
    const appSub = AppState.addEventListener("change", (state) => {
      if (state === "active") tick();
    });

    return () => {
      clearInterval(interval);
      appSub.remove();
    };
  }, [
    session?.id,
    session?.elapsedMs,
    session?.startedAt,
    session?.timerStatus,
  ]);

  return Math.floor(elapsedMs / 1000);
}
