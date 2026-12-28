import { t } from "../i18n/t";
// A student's result in one exam, from
// GET exam-results/exams/{examId}/students/{studentId}/results:
// { exam: { exam_id, exam_name, exam_type, semester, level_name, specialty_name,
//           start_date, end_date, max_score },
//   released, published_at,
//   result: null | { exam_status, gpa, passing_gpa, gpa_shortfall, total_score,
//           max_total_score, courses, courses_passed, courses_failed, total_credits },
//   courses: [{ course_id, course_code, course_title, credit, score, max_score,
//           letter_grade, grade_points, grade_status, determinant, resit_result,
//           resit_applied, original_letter_grade, original_grade_points,
//           original_grade_status, resit_score, resit_exam_name }],
//   original_result: null | { exam_status, gpa, courses_passed, courses_failed } }
// A course the student resat shows the resit outcome (grade, points, status),
// with what the exam gave in original_*; its score stays the exam score.
// Anything missing or malformed reads as "no result" rather than failing.

const num = (value) => {
  const n = Number(value);
  return value !== null && value !== undefined && value !== "" && Number.isFinite(n) ? n : null;
};
const str = (value) => (typeof value === "string" && value.trim() ? value.trim() : null);
const lower = (value) => str(value)?.toLowerCase() ?? null;

/** 80 → "80", 2.666 → "2.67". */
export const formatNumber = (n) => (n == null ? "–" : String(Math.round(n * 100) / 100));

/** GPAs read best with two decimals: 2.5 → "2.50". */
export const formatGpa = (n) => (n == null ? "–" : n.toFixed(2));

function toCourse(c, i, examMax) {
  if (!c || typeof c !== "object") return null;
  const status = lower(c.grade_status);
  const score = num(c.score);
  const max = num(c.max_score) ?? examMax;
  return {
    id: str(c.course_id) ?? `course-${i}`,
    code: str(c.course_code) ?? "",
    title: str(c.course_title) ?? str(c.course_code) ?? t("Course"),
    credit: num(c.credit),
    score,
    max,
    // How far through the marks the score is, 0–1, for the score bar.
    share: score != null && max ? Math.min(Math.max(score / max, 0), 1) : null,
    grade: str(c.letter_grade) ?? "–",
    points: num(c.grade_points),
    passed: status === "passed" || status === "pass",
    failed: status === "failed" || status === "fail",
    determinant: str(c.determinant),
    resit: lower(c.resit_result) === "resit" || status === "failed" || status === "fail",
    resitApplied: c.resit_applied === true,
    originalGrade: str(c.original_letter_grade),
    resitScore: num(c.resit_score),
    resitExamName: str(c.resit_exam_name),
  };
}

/** The `exam` block the result and standings responses share. */
export function toExamInfo(exam) {
  const e = exam && typeof exam === "object" ? exam : {};
  return {
    id: str(e.exam_id),
    name: str(e.exam_name),
    type: lower(e.exam_type),
    semester: str(e.semester),
    level: str(e.level_name),
    specialty: str(e.specialty_name),
    maxScore: num(e.max_score),
  };
}

/** The response as the results screen shows it, or null when it isn't one. */
export function toExamResult(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const exam = data.exam && typeof data.exam === "object" ? data.exam : {};
  const examMax = num(exam.max_score);
  const r = data.result && typeof data.result === "object" ? data.result : null;
  const status = lower(r?.exam_status);
  const courses = (Array.isArray(data.courses) ? data.courses : [])
    .map((c, i) => toCourse(c, i, examMax))
    .filter(Boolean);
  return {
    exam: toExamInfo(exam),
    released: data.released === true,
    publishedAt: str(data.published_at),
    result: r
      ? {
          passed: status === "passed",
          failed: status === "failed",
          gpa: num(r.gpa),
          passingGpa: num(r.passing_gpa),
          shortfall: num(r.gpa_shortfall),
          totalScore: num(r.total_score),
          maxTotalScore: num(r.max_total_score),
          courses: num(r.courses) ?? courses.length,
          coursesPassed: num(r.courses_passed) ?? courses.filter((c) => c.passed).length,
          coursesFailed: num(r.courses_failed) ?? courses.filter((c) => c.failed).length,
          credits: num(r.total_credits),
        }
      : null,
    courses,
  };
}

export const fold = (value) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

/** Courses matching a filter ("all" | "passed" | "resit") and a search on title or code. */
export function filterCourses(courses, filter, query) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  return courses.filter((c) => {
    if (filter === "passed" && !c.passed) return false;
    if (filter === "resit" && !c.resit) return false;
    if (!words.length) return true;
    const hay = fold(`${c.title} ${c.code} ${c.code.replace(/\s+/g, "")} ${c.grade}`);
    return words.every((w) => hay.includes(w));
  });
}
