// The class standings of one exam, from
// GET exam-results/exams/{examId}/students/{studentId}/standings:
// { exam: { exam_id, exam_name, exam_type, semester, level_name, specialty_name,
//           start_date, end_date, max_score },
//   released, published_at, total_candidates,
//   me: null | { position, tied, gpa, total_score, exam_status },
//   standings: [{ position, tied, student_id, name, avatar_object_key, gpa, is_me }] }
// Students sharing a GPA and total share a position (1, 2, 2, 4). Anything
// missing or malformed reads as "nothing to show" rather than failing.
import { assetUrl } from "./assets";
import { fold, toExamInfo } from "./examResult";
import { t } from "../i18n/t";

const num = (value) => {
  const n = Number(value);
  return value !== null && value !== undefined && value !== "" && Number.isFinite(n) ? n : null;
};
const str = (value) => (typeof value === "string" && value.trim() ? value.trim() : null);

/** "Ada Lovelace" → "AL". */
const initialsOf = (name) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

/** 1 → "1st", 2 → "2nd", 11 → "11th", 23 → "23rd". */
export const ordinal = (n) => {
  const v = Math.trunc(Number(n));
  if (!Number.isFinite(v) || v < 1) return "–";
  const suffix = v % 100 >= 11 && v % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][v % 10] ?? "th";
  return `${v}${suffix}`;
};

function toRow(row, i) {
  if (!row || typeof row !== "object") return null;
  const position = num(row.position);
  if (position == null) return null;
  const name = str(row.name) ?? t("Student");
  return {
    id: str(row.student_id) ?? `student-${i}`,
    position,
    tied: row.tied === true,
    name,
    initials: initialsOf(name),
    avatar: assetUrl(row.avatar_object_key),
    gpa: num(row.gpa),
    isMe: row.is_me === true,
  };
}

/** The response as the standings screen shows it, or null when it isn't one. */
export function toExamStandings(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const rows = (Array.isArray(data.standings) ? data.standings : [])
    .map(toRow)
    .filter(Boolean)
    .sort((a, b) => a.position - b.position);
  const me = data.me && typeof data.me === "object" && num(data.me.position) != null ? data.me : null;
  const status = str(me?.exam_status)?.toLowerCase();
  const total = num(data.total_candidates) ?? rows.length;
  const position = me ? num(me.position) : null;
  const sharing = me ? Math.max(rows.filter((r) => r.position === position).length - 1, 0) : 0;
  return {
    exam: toExamInfo(data.exam),
    released: data.released === true,
    publishedAt: str(data.published_at),
    total,
    me: me
      ? {
          position,
          tied: me.tied === true,
          // Others with the same position (not counting the student).
          tiedWith: sharing,
          gpa: num(me.gpa),
          totalScore: num(me.total_score),
          passed: status === "passed",
          failed: status === "failed",
          // How many came after the student.
          ahead: Math.max(total - position - sharing, 0),
        }
      : null,
    rows,
  };
}

/** Rows whose name matches every word of `query`, or all rows for an empty query. */
export function searchStandings(rows, query) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return rows;
  return rows.filter((r) => {
    const hay = fold(`${r.name} ${r.isMe ? "you me" : ""}`);
    return words.every((w) => hay.includes(w));
  });
}
