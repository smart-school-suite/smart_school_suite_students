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
