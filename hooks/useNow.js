import { useEffect, useState } from "react";
import { AppState } from "react-native";

/**
 * The current time, refreshed every `intervalMs` (aligned to the interval so
 * every clock on screen changes together) and whenever the app comes back to
 * the foreground, so countdowns are never stale after the phone was locked.
 */
export function useNow(intervalMs = 30000) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let timeout;
    const tick = () => {
      setNow(new Date());
      timeout = setTimeout(tick, intervalMs - (Date.now() % intervalMs));
    };
    timeout = setTimeout(tick, intervalMs - (Date.now() % intervalMs));
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") setNow(new Date());
    });
    return () => {
      clearTimeout(timeout);
      sub.remove();
    };
  }, [intervalMs]);

  return now;
}
