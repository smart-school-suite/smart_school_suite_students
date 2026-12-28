// Turns the semester timetable slots response (see mocks/home.js) into what the
// Schedule screen shows. Every function tolerates missing or partial data.
import { toCourseType } from "./courseData";
import { currentLanguage, t as tr } from "../i18n/t";

const DAY_NAMES = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

const toMinutes = (hhmm) => {
  const [h, m] = String(hhmm ?? "").split(":").map(Number);
  return Number.isFinite(h) ? h * 60 + (Number.isFinite(m) ? m : 0) : null;
};

// Slots carry their course types and hall types by name.
const COURSE_TYPE_KEYS = { theoritical: "theoritical.course", theoretical: "theoritical.course", practical: "practical.course" };
const courseTypeTag = (name) =>
  toCourseType({ id: name, name, key: COURSE_TYPE_KEYS[String(name ?? "").toLowerCase()] ?? name });

/** True when the hall is a lab ("Practical Hall", "Laboratory", …). */
const isLabHall = (types) => (types ?? []).some((t) => /practical|lab/i.test(String(t)));

/** One slot -> what a lecture row and the lecture sheet need. */
const toLecture = (slot) => {
  const start = toMinutes(slot.start_time);
  const end = toMinutes(slot.end_time);
  return {
    ...slot,
    day: String(slot.day ?? "").toLowerCase(),
    minutes: start !== null && end !== null ? Math.max(0, end - start) : 0,
    types: (slot.course_types ?? []).map(courseTypeTag).filter(Boolean),
    isLab: isLabHall(slot.hall_types),
    // A slot with no course that is not a break is a free period.
    free: !slot.break && !slot.course_id,
    is_joint: Boolean(slot.is_joint),
    shared_specialties: Array.isArray(slot.shared_specialties) ? slot.shared_specialties : [],
  };
};

/** Every slot of the week, breaks and free periods included, keyed by weekday index (0 = Sunday). */
export function toWeekAgenda(response) {
  const week = {};
  for (const day of response?.timetable ?? []) {
    const index = DAY_NAMES.indexOf(String(day?.day ?? "").toLowerCase());
    if (index < 0) continue;
    week[index] = (day.slots ?? [])
      .filter((s) => s && s.start_time && s.end_time)
      .map(toLecture)
      .sort((a, b) => (toMinutes(a.start_time) ?? 0) - (toMinutes(b.start_time) ?? 0));
  }
  return week;
}

/** True for a lecture, false for a break or a free period. */
export const isLecture = (slot) => Boolean(slot) && !slot.break && !slot.free;

// Gaps shorter than this are just the walk to the next hall.
const MIN_FREE_MINUTES = 30;

/**
 * When the school day runs on each weekday, from the timetable's school_days
 * (the operational period it was generated with): { [weekday index]: { start_time, end_time } }.
 */
export function toSchoolDays(response) {
  const days = {};
  for (const d of Array.isArray(response?.school_days) ? response.school_days : []) {
    const index = DAY_NAMES.indexOf(String(d?.day ?? "").toLowerCase());
    const start = toMinutes(d?.start_time);
    const end = toMinutes(d?.end_time);
    if (index < 0 || start === null || end === null || end <= start) continue;
    days[index] = { start_time: d.start_time, end_time: d.end_time };
  }
  return days;
}

const freePeriod = (from, to) => ({
  id: `free-${from.getTime()}`,
  free: true,
  start: new Date(from),
  end: new Date(to),
  minutes: Math.round((to - from) / 60000),
});

/**
 * The day's items (each with `start` and `end` dates), sorted, with a free
 * period wherever nothing is scheduled for MIN_FREE_MINUTES or more. With
 * the school day's bounds ({ start, end } dates), the time before the first
 * item and after the last one is filled too, so the whole day shows.
 */
export function withFreePeriods(items, bounds) {
  const sorted = [...(items ?? [])].sort((a, b) => a.start - b.start);
  const enough = (from, to) => to - from >= MIN_FREE_MINUTES * 60000;
  const out = [];
  let reach = bounds?.start && sorted.length && bounds.start < sorted[0].start ? bounds.start : null;
  for (const item of sorted) {
    if (reach && enough(reach, item.start)) out.push(freePeriod(reach, item.start));
    out.push(item);
    if (!reach || item.end > reach) reach = item.end;
  }
  if (reach && bounds?.end && enough(reach, bounds.end)) out.push(freePeriod(reach, bounds.end));
  return out;
}

/** All lectures of one course across the week, in week order (Monday first). */
export function courseLectures(week, courseId) {
  const order = [1, 2, 3, 4, 5, 6, 0];
  return order.flatMap((d) => (week[d] ?? []).filter((s) => !s.break && s.course_id === courseId));
}

/** Monday of the week that holds `date`. */
export const startOfWeek = (date) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
};

/** The 7 dates of the week starting on `monday`. */
export const weekDates = (monday) =>
  Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(d.getDate() + i);
    return d;
  });

/** "monday" -> "Monday" */
export const dayLabel = (day) => {
  const d = String(day ?? "");
  return d ? d.charAt(0).toUpperCase() + d.slice(1) : "";
};

/** "13:00" -> "1:00 PM" */
export const clockLabel = (hhmm) => {
  const mins = toMinutes(hhmm);
  if (mins === null) return "";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (currentLanguage() === "fr") return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

const WEEK_MS = 7 * 86400000;
// "2026-12-05" or "2026-12-05T00:00:00.000000Z": the calendar date, local.
const parseDay = (key) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(key ?? ""));
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
};
const titleCase = (s) => String(s ?? "").replace(/\b\w/g, (ch) => ch.toUpperCase());

/**
 * School semester details -> { name, start, end, weeks, weekOf(date), clamp(date) }.
 * Without usable dates the calendar is left unbounded (start/end null).
 */
export function toSemester(response) {
  const start = parseDay(response?.start_date);
  const end = parseDay(response?.end_date);
  const bounded = start && end && start <= end;
  const weekOf = (date) =>
    bounded ? Math.floor((startOfWeek(date) - startOfWeek(start)) / WEEK_MS) + 1 : null;
  return {
    name: titleCase(response?.semester?.name) || tr("Semester"),
    start: bounded ? start : null,
    end: bounded ? end : null,
    weeks: bounded ? weekOf(end) : null,
    weekOf,
    /** The date, kept inside the semester. */
    clamp: (date) => {
      if (!bounded) return date;
      if (date < start) return new Date(start);
      if (date > new Date(end.getFullYear(), end.getMonth(), end.getDate(), 23, 59, 59)) return new Date(end);
      return date;
    },
    contains: (date) => !bounded || (date >= start && date <= new Date(end.getFullYear(), end.getMonth(), end.getDate(), 23, 59, 59)),
  };
}
