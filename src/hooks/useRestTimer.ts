import { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_REST_SECONDS,
  getRestRemainingSeconds,
  signalRestComplete,
} from "../utils/restTimer";

export type RestTimerState = {
  active: boolean;
  remainingSeconds: number;
  totalSeconds: number;
  start: (seconds?: number) => void;
  skip: () => void;
  addSeconds: (seconds: number) => void;
};

/** Countdown rest timer that signals (vibrate) when finished. */
export function useRestTimer(
  defaultSeconds: number = DEFAULT_REST_SECONDS,
): RestTimerState {
  const [endsAtMs, setEndsAtMs] = useState<number | null>(null);
  const [totalSeconds, setTotalSeconds] = useState(defaultSeconds);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const completedRef = useRef(false);

  const start = useCallback(
    (seconds: number = defaultSeconds) => {
      const duration = Math.max(1, Math.floor(seconds));
      completedRef.current = false;
      setTotalSeconds(duration);
      setEndsAtMs(Date.now() + duration * 1000);
      setRemainingSeconds(duration);
    },
    [defaultSeconds],
  );

  const skip = useCallback(() => {
    completedRef.current = true;
    setEndsAtMs(null);
    setRemainingSeconds(0);
  }, []);

  const addSeconds = useCallback((seconds: number) => {
    const bump = Math.floor(seconds);
    if (bump === 0) return;
    setEndsAtMs((prev) => {
      const base = prev ?? Date.now();
      const next = base + bump * 1000;
      completedRef.current = false;
      setTotalSeconds((total) => Math.max(1, total + bump));
      return next;
    });
  }, []);

  useEffect(() => {
    if (endsAtMs == null) return;

    const tick = () => {
      const left = getRestRemainingSeconds(endsAtMs);
      setRemainingSeconds(left);
      if (left <= 0 && !completedRef.current) {
        completedRef.current = true;
        setEndsAtMs(null);
        signalRestComplete();
      }
    };

    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [endsAtMs]);

  return {
    active: endsAtMs != null && remainingSeconds > 0,
    remainingSeconds,
    totalSeconds,
    start,
    skip,
    addSeconds,
  };
}
