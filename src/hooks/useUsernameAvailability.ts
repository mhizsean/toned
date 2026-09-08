import { useEffect, useState } from "react";
import { checkUsernameAvailable } from "../api/auth";
import { isValidUsername, normalizeUsername } from "../utils/username";

export const USERNAME_CHECK_DEBOUNCE_MS = 300;

export type UsernameCheckStatus =
  | "idle"
  | "checking"
  | "available"
  | "taken"
  | "error";

export type UsernameCheck = {
  status: UsernameCheckStatus;
  reason: string | null;
};

function isOwnHandle(username: string, currentUsername?: string): boolean {
  if (!currentUsername) return false;
  return (
    isValidUsername(username) &&
    normalizeUsername(username) === normalizeUsername(currentUsername)
  );
}

export function useUsernameAvailability(
  username: string,
  options: { currentUsername?: string; enabled?: boolean } = {},
): UsernameCheck {
  const { currentUsername, enabled = true } = options;
  const [result, setResult] = useState<UsernameCheck>(() =>
    isOwnHandle(username, currentUsername)
      ? { status: "available", reason: null }
      : { status: "idle", reason: null },
  );

  useEffect(() => {
    if (!enabled) {
      setResult({ status: "idle", reason: null });
      return;
    }

    if (!username || !isValidUsername(username)) {
      setResult({ status: "idle", reason: null });
      return;
    }

    if (isOwnHandle(username, currentUsername)) {
      setResult({ status: "available", reason: null });
      return;
    }

    let cancelled = false;
    const controller = new AbortController();
    setResult({ status: "checking", reason: null });
    const timer = setTimeout(() => {
      checkUsernameAvailable(username, controller.signal)
        .then((res) => {
          if (cancelled) return;
          if (res.available) {
            setResult({ status: "available", reason: null });
            return;
          }
          setResult({
            status: "taken",
            reason: res.reason ?? "That username is taken",
          });
        })
        .catch((error: unknown) => {
          if (cancelled) return;
          if (error instanceof Error && error.name === "AbortError") return;
          setResult({ status: "error", reason: null });
        });
    }, USERNAME_CHECK_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      controller.abort();
      clearTimeout(timer);
    };
  }, [username, currentUsername, enabled]);

  return result;
}
