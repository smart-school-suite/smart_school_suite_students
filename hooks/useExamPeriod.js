import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { inExamPeriod, msToNextSwap } from "../utils/examTimetable";

// setTimeout cannot wait longer than this; a longer wait just checks again.
const MAX_WAIT_MS = 24 * 60 * 60 * 1000;

/**
 * Whether the exam period `period` (from examWindow) is on right now. It
 * changes at the exact moment the period starts or ends, and is checked
 * again whenever the app comes back to the foreground.
 */
export function useExamPeriod(period) {
  const [on, setOn] = useState(() => inExamPeriod(period, new Date()));

  useEffect(() => {
    let timer;
    const check = () => {
      clearTimeout(timer);
      const now = new Date();
      setOn(inExamPeriod(period, now));
      const wait = msToNextSwap(period, now);
      // A moment after the boundary, so the check lands on the new side of it.
      if (wait !== null) timer = setTimeout(check, Math.min(wait + 250, MAX_WAIT_MS));
    };
    check();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") check();
    });
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, [period]);

  return on;
}
