// Turns backend responses (see mocks/home.js for their shapes) into what the
// Home screen shows. Every function tolerates missing or partial data.
import { fromDateKey, toDateKey } from "./schedule";

const DAY_INDEX = { sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6 };

/** Laravel may hand JSON columns back still encoded as a string. */
const parseJson = (value, fallback) => {
  if (typeof value !== "string") return value ?? fallback;
  try {
    return JSON.parse(value) ?? fallback;
  } catch {
    return fallback;
  }
};

/**
 * Semester timetable slots response -> { [weekday 0-6]: lectures[] }.
 * Breaks and empty slots are left out.
 */
export function toWeeklyTimetable(response) {
  const week = {};
  for (const day of response?.timetable ?? []) {
    const index = DAY_INDEX[String(day?.day ?? "").toLowerCase()];
    if (index === undefined) continue;
    week[index] = (day.slots ?? []).filter(
      (s) => s && !s.break && s.course_id && s.start_time && s.end_time,
    );
  }
  return week;
}

/** Student announcements response -> flat list the cards and sheet use, newest first. */
export function toAnnouncements(rows) {
  return (Array.isArray(rows) ? rows : [])
    .map((row) => {
      const a = row?.announcement ?? row;
      if (!a?.id) return null;
      const label = a.announcement_label ?? null;
      const tags = parseJson(a.tags, []);
      return {
        id: a.id,
        title: a.title ?? "",
        content: a.content ?? "",
        published_at: a.published_at ?? a.created_at ?? null,
        expires_at: a.expires_at ?? null,
        label: label?.name ?? "info",
        labelColor: parseJson(label?.color, null),
        category: a.announcement_category?.name ?? null,
        tags: (Array.isArray(tags) ? tags : []).map((t) => (typeof t === "string" ? t : t?.name)).filter(Boolean),
        seen: Boolean(row?.seen_at),
      };
    })
    .filter(Boolean)
    .sort((a, b) => new Date(b.published_at) - new Date(a.published_at));
}

/** Announcement labels response -> tab list, "all" first. */
export function toAnnouncementTabs(labels) {
  const list = (Array.isArray(labels) ? labels : []).filter((l) => l?.name && l.status !== false);
  const names = list.map((l) => l.name);
  return ["all", ...names.filter((n) => n !== "all")].map((name) => ({
    id: name,
    color: parseJson(list.find((l) => l.name === name)?.color, null),
  }));
}

/** Student exams response -> the next exam that has not ended yet (or null). */
export function pickUpcomingExam(response, now = new Date()) {
  const today = toDateKey(now);
  const exams = (Array.isArray(response) ? response : [])
    .flatMap((semester) => semester?.exams ?? [])
    .filter((e) => e?.exam_id && e.start_date && (e.end_date ?? e.start_date) >= today);
  exams.sort((a, b) => (fromDateKey(a.start_date) ?? 0) - (fromDateKey(b.start_date) ?? 0));
  return exams[0] ?? null;
}
