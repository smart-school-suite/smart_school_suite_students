// Grade scale helpers. Built on the `exam/{examId}/grade-scale` response:
// { exam: { exam_name, exam_type, semester, level_name, specialty_name },
//   grade_scale: [{ id, grade, determinant, grade_points, grade_status,
//                   minimum_score, maximum_score }] }
// The API fills missing text with "N/A"; that is treated as missing here.

const text = (value) => {
  const s = typeof value === "string" ? value.trim() : "";
  return s && s.toUpperCase() !== "N/A" ? s : null;
};

const number = (value) => {
  const n = Number(value);
  return value !== null && value !== "" && Number.isFinite(n) ? n : null;
};

/** 70 → "70", 69.99 → "69.99", 3.5 → "3.5". */
export const formatScore = (n) => (n == null ? "–" : String(Math.round(n * 100) / 100));

/** "3.0" for grade points, which read best with one decimal. */
export const formatPoints = (n) => (n == null ? "–" : n.toFixed(1));

/**
 * The grade scale as rows, best grade first. Rows without a score range are
 * dropped, since they cannot be placed on the scale.
 */
export function toGradeRows(scale) {
  return (Array.isArray(scale) ? scale : [])
    .map((g, i) => {
      const min = number(g?.minimum_score);
      const max = number(g?.maximum_score);
      if (min == null || max == null) return null;
      const status = text(g?.grade_status)?.toLowerCase() ?? null;
      return {
        id: g?.id ?? `grade-${i}`,
        grade: text(g?.grade) ?? "–",
        determinant: text(g?.determinant),
        points: number(g?.grade_points),
        min: Math.min(min, max),
        max: Math.max(min, max),
        passed: status === "passed",
        failed: status === "failed",
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.min - a.min);
}

/**
 * What the scale says at a glance: the score needed to pass (the lowest
 * passing grade's minimum), the top of the scale, the best grade, and how
 * many grades pass or fail.
 */
export function gradeScaleSummary(rows) {
  const passing = rows.filter((r) => r.passed);
  return {
    passMark: passing.length ? Math.min(...passing.map((r) => r.min)) : null,
    lowest: rows.length ? Math.min(...rows.map((r) => r.min)) : 0,
    highest: rows.length ? Math.max(...rows.map((r) => r.max)) : 0,
    top: rows[0] ?? null,
    passingCount: passing.length,
    failingCount: rows.filter((r) => r.failed).length,
  };
}

/**
 * The grade a score falls in. Ranges usually leave a gap (60 – 69.99, then
 * 70 – 79.99), so a score belongs to the best grade whose minimum it reaches.
 */
export function gradeForScore(rows, score) {
  if (score == null || !rows.length) return null;
  const { lowest, highest } = gradeScaleSummary(rows);
  if (score < lowest || score > highest) return null;
  return rows.find((r) => score >= r.min) ?? null;
}

const fold = (value) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

/**
 * Rows matching a search. A number ("63", "63.5") finds the grade that score
 * falls in, and `score` says so; anything else must match the grade letter,
 * its description, pass/fail or its grade points, word by word. A blank
 * query returns every row.
 */
export function searchGradeRows(rows, query) {
  const q = String(query ?? "").trim();
  if (!q) return { rows, score: null };
  const asNumber = /^\d+(\.\d+)?$/.test(q) ? Number(q) : null;
  if (asNumber != null) {
    const hit = gradeForScore(rows, asNumber);
    return { rows: hit ? [hit] : [], score: asNumber };
  }
  const words = fold(q).split(/\s+/).filter(Boolean);
  return {
    score: null,
    rows: rows.filter((r) => {
      const hay = fold(
        [r.grade, r.determinant, r.passed ? "pass passed" : "", r.failed ? "fail failed resit" : "", formatPoints(r.points)].join(" "),
      );
      // A lone grade letter matches grades only, so "b" brings up B+ and B
      // but not every "below average"; "b+" matches B+ alone.
      if (words.length === 1 && /^[a-z]$/.test(words[0])) return fold(r.grade).startsWith(words[0]);
      if (words.length === 1 && /^[a-z][+-]$/.test(words[0])) return fold(r.grade) === words[0];
      return words.every((w) => hay.includes(w));
    }),
  };
}
