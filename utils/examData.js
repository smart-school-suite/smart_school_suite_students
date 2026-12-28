// Turns the exams-all response (see mocks/exams.js) into what the Exams screen
// shows. Every function tolerates missing or partial data.
import { semesterLabel } from "./courseData";
import { fromDateKey } from "./schedule";
import { TAG_COLORS } from "./tagColors";
import { dateLocale, t, tn } from "../i18n/t";

/** The seeded exam type names misspell "Continuous Assessment"; show it correctly. */
export const examDisplayName = (name) =>
  String(name ?? t("Exam"))
    .replace(/continou?s\s+acc?ess?ment/i, "Continuous Assessment")
    .trim();

// Exam kinds are plain information, so they use the soft tag colours.
const KINDS = {
  ca: { id: "ca", label: "CA", ...TAG_COLORS.violet },
  exam: { id: "exam", get label() {
    return t("Exam");
  }, ...TAG_COLORS.indigo },
  resit: { id: "resit", get label() {
    return t("Resit");
  }, ...TAG_COLORS.fuchsia },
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
  { id: "all", label: t("All"), count: groups.reduce((sum, g) => sum + g.exams.length, 0) },
  ...groups.map((g) => ({ id: g.semesterId, label: g.semester, count: g.exams.length })),
];

/** "13 – 24 Dec 2026", "28 Nov – 3 Dec 2026" or "30 Dec 2026 – 4 Jan 2027": the exam window, short. */
export function examPeriod(start, end) {
  const a = fromDateKey(start);
  const b = fromDateKey(end);
  if (!a) return null;
  const full = (d) => d.toLocaleDateString(dateLocale(), { day: "numeric", month: "short", year: "numeric" });
  if (!b || b <= a) return full(a);
  if (a.getFullYear() !== b.getFullYear()) return `${full(a)} – ${full(b)}`;
  if (a.getMonth() !== b.getMonth()) {
    return `${a.toLocaleDateString(dateLocale(), { day: "numeric", month: "short" })} – ${full(b)}`;
  }
  return `${a.getDate()} – ${full(b)}`;
}

/** Whole days from start to end, both included ("12 days"). */
export function examDays(start, end) {
  const a = fromDateKey(start);
  const b = fromDateKey(end);
  if (!a || !b || b < a) return null;
  const days = Math.round((b - a) / 86400000) + 1;
  return tn(days, "{0} day", "{0} days");
}

const fold = (text) =>
  String(text ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** Everything a student might type to find an exam, folded for matching. */
const examSearchText = (exam, semester) =>
  fold(
    [
      examDisplayName(exam.exam_name),
      exam.exam_name,
      examKind(exam.exam_name, exam.exam_kind)?.label,
      exam.specialty_name,
      exam.level_name,
      semester,
      examPeriod(exam.start_date, exam.end_date),
      exam.result_released ? "results released out" : "",
    ].join(" "),
  );

/**
 * Exam groups narrowed to the exams that match `query`: every word of it must
 * appear in the exam's name, kind (CA, exam, resit), specialty, level,
 * semester or dates ("dec"). Groups left empty are dropped. A blank query
 * returns the groups unchanged.
 */
export function searchExamGroups(groups, query) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return groups ?? [];
  return (groups ?? [])
    .map((g) => ({
      ...g,
      exams: g.exams.filter((exam) => {
        const text = examSearchText(exam, g.semester);
        return words.every((w) => text.includes(w));
      }),
    }))
    .filter((g) => g.exams.length);
}
