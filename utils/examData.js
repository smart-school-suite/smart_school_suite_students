// Turns the exams-all response (see mocks/exams.js) into what the Exams screen
// shows. Every function tolerates missing or partial data.
import { semesterLabel } from "./courseData";
import { fromDateKey } from "./schedule";
import { TAG_COLORS } from "./tagColors";

/** The seeded exam type names misspell "Continuous Assessment"; show it correctly. */
export const examDisplayName = (name) =>
  String(name ?? "Exam")
    .replace(/continou?s\s+acc?ess?ment/i, "Continuous Assessment")
    .trim();

// Exam kinds are plain information, so they use the soft tag colours.
const KINDS = {
  ca: { id: "ca", label: "CA", ...TAG_COLORS.violet },
  exam: { id: "exam", label: "Exam", ...TAG_COLORS.indigo },
  resit: { id: "resit", label: "Resit", ...TAG_COLORS.fuchsia },
};

/** CA, Exam or Resit: the API's exam_kind, else guessed from the exam's name. */
export const examKind = (name, kind) => {
  if (KINDS[kind]) return KINDS[kind];
  const n = String(name ?? "");
  if (/resit/i.test(n)) return KINDS.resit;
  if (/\bCA\b|continou?s|assessment|accessment/i.test(n)) return KINDS.ca;
  return KINDS.exam;
};

/** exams-all response -> [{ semesterId, semester, exams[] }], exams in date order. */
export function toExamGroups(response) {
  return (Array.isArray(response) ? response : [])
    .map((group, i) => ({
      semesterId: group?.semesterId ?? `semester-${i}`,
      semester: semesterLabel(group?.semester),
      exams: (Array.isArray(group?.exams) ? group.exams : [])
        .filter((e) => e?.exam_id)
        .sort((a, b) => (fromDateKey(a.start_date) ?? 0) - (fromDateKey(b.start_date) ?? 0)),
    }))
    .filter((g) => g.exams.length);
}

/** Tabs: "All" + one per semester, with counts. */
export const toExamTabs = (groups) => [
  { id: "all", label: "All", count: groups.reduce((sum, g) => sum + g.exams.length, 0) },
  ...groups.map((g) => ({ id: g.semesterId, label: g.semester, count: g.exams.length })),
];

/** "13 – 24 Dec 2026", "28 Nov – 3 Dec 2026" or "30 Dec 2026 – 4 Jan 2027": the exam window, short. */
export function examPeriod(start, end) {
  const a = fromDateKey(start);
  const b = fromDateKey(end);
  if (!a) return null;
  const full = (d) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  if (!b || b <= a) return full(a);
  if (a.getFullYear() !== b.getFullYear()) return `${full(a)} – ${full(b)}`;
  if (a.getMonth() !== b.getMonth()) {
    return `${a.toLocaleDateString("en-GB", { day: "numeric", month: "short" })} – ${full(b)}`;
  }
  return `${a.getDate()} – ${full(b)}`;
}

/** Whole days from start to end, both included ("12 days"). */
export function examDays(start, end) {
  const a = fromDateKey(start);
  const b = fromDateKey(end);
  if (!a || !b || b < a) return null;
  const days = Math.round((b - a) / 86400000) + 1;
  return `${days} ${days === 1 ? "day" : "days"}`;
}

/** Where an exam stands today: "upcoming", "ongoing" or "ended". */
export function examPhase(start, end, now = new Date()) {
  const a = fromDateKey(start);
  const b = fromDateKey(end);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (a && today < a) return "upcoming";
  if (b && today > b) return "ended";
  return "ongoing";
}

/** Counts for the top of the Exams screen: results out, ongoing and upcoming exams. */
export function examSummary(groups, now = new Date()) {
  const exams = (groups ?? []).flatMap((g) => g.exams ?? []);
  return {
    resultsOut: exams.filter((e) => e.result_released).length,
    ongoing: exams.filter((e) => examPhase(e.start_date, e.end_date, now) === "ongoing").length,
    upcoming: exams.filter((e) => examPhase(e.start_date, e.end_date, now) === "upcoming").length,
  };
}
