import { currentLanguage, dateLocale, t } from "../i18n/t";
// Time helpers for the live timetable and "time ago" labels.
// All functions are pure (they take `now`), so the UI decides how often to tick.

const pad = (n) => String(n).padStart(2, "0");

/** "YYYY-MM-DD" for a Date, in local time. */
export const toDateKey = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** Reads "YYYY-MM-DD" as a local date (new Date("YYYY-MM-DD") would be UTC). */
export const fromDateKey = (key) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key ?? ""));
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
};

/** A Date on `day` at "HH:mm". */
export const atTime = (day, hhmm) => {
  const [h, m] = String(hhmm).split(":").map(Number);
  const d = new Date(day);
  d.setHours(h || 0, m || 0, 0, 0);
  return d;
};

const startOfDay = (date) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

/** -1 when `day` is before today, 0 for today, 1 for a later day. */
export const compareDay = (day, now) => {
  const a = startOfDay(day).getTime();
  const b = startOfDay(now).getTime();
  return a < b ? -1 : a > b ? 1 : 0;
};

/** "7:30 AM" */
export const formatClock = (date) => {
  const h = date.getHours();
  const m = date.getMinutes();
  // French times use the 24-hour clock: "13:05".
  if (currentLanguage() === "fr") return `${pad(h)}:${pad(m)}`;
  return `${h % 12 || 12}:${pad(m)} ${h < 12 ? "AM" : "PM"}`;
};

/** 45 -> "45 min", 90 -> "1h 30m", 120 -> "2h" */
export const formatDuration = (minutes) => {
  const mins = Math.max(0, Math.round(minutes));
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
};

/** Countdown text that stays readable at any distance: "in 5 min", "in 1h 20m". */
export const formatCountdown = (ms) => {
  const mins = Math.ceil(ms / 60000);
  if (mins <= 1) return "in 1 min";
  return `in ${formatDuration(mins)}`;
};

/**
 * Status of every class on `day`, as of `now`.
 *  - "ongoing":  started and not yet over
 *  - "next":     the first class still to start today
 *  - "upcoming": later today, or any class on a future day
 *  - "done":     already over (or on a past day)
 * Each item gains `start`, `end`, `progress` (0..1) and `msToStart` / `msToEnd`.
 */
export const getDaySchedule = (classes, day, now) => {
  const dayCmp = compareDay(day, now);
  const items = [...(classes ?? [])]
    .map((c) => ({ ...c, start: atTime(day, c.start_time), end: atTime(day, c.end_time) }))
    .sort((a, b) => a.start - b.start);

  let nextAssigned = false;
  return items.map((c) => {
    const msToStart = c.start - now;
    const msToEnd = c.end - now;
    let status;
    if (dayCmp < 0) status = "done";
    else if (dayCmp > 0) status = "upcoming";
    else if (msToEnd <= 0) status = "done";
    else if (msToStart <= 0) status = "ongoing";
    else if (!nextAssigned) {
      status = "next";
      nextAssigned = true;
    } else status = "upcoming";

    const total = c.end - c.start;
    const progress =
      status === "ongoing" && total > 0 ? Math.min(1, Math.max(0, (now - c.start) / total)) : status === "done" ? 1 : 0;
    return { ...c, status, progress, msToStart, msToEnd };
  });
};

/** "Just now", "12 min ago", "3h ago", "Yesterday", "4 days ago", "12 Nov" */
export const timeAgo = (date, now) => {
  const then = date instanceof Date ? date : new Date(date);
  const diff = now - then;
  if (isNaN(diff)) return "";
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return t("Just now");
  if (mins < 60) return t("{0} min ago", [mins]);
  const hours = Math.floor(mins / 60);
  if (hours < 24) return t("{0}h ago", [hours]);
  const days = Math.floor(hours / 24);
  if (days === 1) return t("Yesterday");
  if (days < 7) return t("{0} days ago", [days]);
  return then.toLocaleDateString(dateLocale(), { day: "numeric", month: "short" });
};

/** Short label for inside a countdown ring: "45m", "1h 20m" -> "1h20", "2h". */
export const formatCompact = (ms) => {
  const mins = Math.max(1, Math.ceil(ms / 60000));
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`;
};
