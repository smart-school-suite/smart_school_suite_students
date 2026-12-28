import { dateLocale, t } from "../i18n/t";
// Turns the API's exam timetable (GET exam-timetable/student/{id}/exam/{examId}/timetable
// or .../current: { exam, slots }) into what the exam timetable screen and
// Home show, and works out the exam period Home swaps the class timetable
// out for. Plain functions with no imports, so they can be tested in Node.

const pad = (n) => String(n).padStart(2, "0");

const toMinutes = (hhmm) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(hhmm ?? ""));
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};

/** "YYYY-MM-DD" for a Date, in local time. */
export const dayKey = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** "YYYY-MM-DD" (+ optional "HH:mm") as a local Date, or null. */
export const localDate = (key, hhmm = "00:00") => {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key ?? ""));
  const minutes = toMinutes(hhmm);
  if (!d || minutes === null) return null;
  return new Date(Number(d[1]), Number(d[2]) - 1, Number(d[3]), Math.floor(minutes / 60), minutes % 60);
};

/** "Amphi 300" or "Amphi 300 / Hall B". */
const hallLabel = (halls) => (Array.isArray(halls) ? halls.filter(Boolean).join(" / ") : "");

/**
 * The papers of an exam, in date and time order, each shaped like a
 * lecture so the Schedule's rows and Home's cards can show it: start and end
 * times, `minutes`, `hall_name`, and the first invigilator as `teacher_name`.
 * Slots without a date or times are left out.
 */
export function toExamPapers(slots) {
  return (Array.isArray(slots) ? slots : [])
    .filter((s) => s && localDate(s.date) && toMinutes(s.start_time) !== null && toMinutes(s.end_time) !== null)
    .map((s) => {
      const invigilators = (Array.isArray(s.invigilators) ? s.invigilators : []).filter((i) => i && i.name);
      return {
        ...s,
        id: String(s.id ?? `${s.date}-${s.start_time}-${s.course_id ?? ""}`),
        course_title: s.course_title || t("Exam paper"),
        minutes: Math.max(0, toMinutes(s.end_time) - toMinutes(s.start_time)),
        hall_name: hallLabel(s.halls),
        invigilators,
        teacher_name: invigilators[0]?.name ?? "",
        types: [],
      };
    })
    .sort((a, b) => (a.date === b.date ? toMinutes(a.start_time) - toMinutes(b.start_time) : a.date < b.date ? -1 : 1));
}

/** The papers on one day ("YYYY-MM-DD" or a Date). */
export const papersOn = (papers, day) => {
  const key = day instanceof Date ? dayKey(day) : day;
  return papers.filter((p) => p.date === key);
};

/**
 * When the exam period runs: from the start of the first paper's day to the
 * end of the last paper. `firstDay` and `lastDay` are midnight of those days
 * (for the date wheel). Null without papers.
 */
export function examWindow(papers) {
  if (!papers?.length) return null;
  const first = papers[0];
  let end = null;
  for (const p of papers) {
    const e = localDate(p.date, p.end_time);
    if (e && (!end || e > end)) end = e;
  }
  const last = papers[papers.length - 1];
  return { start: localDate(first.date), end, firstDay: localDate(first.date), lastDay: localDate(last.date) };
}

/** Whether Home shows the exam timetable at `now`: from the first exam day until the last paper ends. */
export const inExamPeriod = (window, now) => Boolean(window && now >= window.start && now < window.end);

/**
 * Milliseconds until the exam period starts or ends, whichever comes next,
 * so Home can swap timetables at that moment; null once it is over.
 */
export function msToNextSwap(window, now) {
  if (!window) return null;
  if (now < window.start) return window.start - now;
  if (now < window.end) return window.end - now;
  return null;
}

/** "14 – 18 Dec" or "28 Nov – 3 Dec": the exam's days, short. */
export function examRangeLabel(window) {
  if (!window) return "";
  const day = (d, withMonth) => `${d.getDate()}${withMonth ? ` ${d.toLocaleDateString(dateLocale(), { month: "short" })}` : ""}`;
  const sameMonth =
    window.firstDay.getMonth() === window.lastDay.getMonth() && window.firstDay.getFullYear() === window.lastDay.getFullYear();
  if (window.firstDay.getTime() === window.lastDay.getTime()) return day(window.firstDay, true);
  return `${day(window.firstDay, !sameMonth)} – ${day(window.lastDay, true)}`;
}

/**
 * Whether `exam` is a resit: the API's exam_kind ("resit"), else a name such
 * as "Resit Exam". Resits have their own timetable endpoint and screen.
 */
export const isResit = (exam) =>
  String(exam?.exam_kind ?? "").toLowerCase() === "resit" || (!exam?.exam_kind && /resit/i.test(String(exam?.exam_name ?? "")));

/** The screen with this exam's timetable: the resit timetable for resits. */
export const timetablePath = (examId, resit) =>
  `/exam/${resit ? "resit-timetable" : "exam-timetable"}/${encodeURIComponent(examId)}`;

/**
 * The resits (from the exams-all list) whose timetable is out and whose last
 * day is today or later, soonest first: the Resit tab links to them.
 */
export function upcomingResits(exams, now) {
  const today = dayKey(now);
  return (Array.isArray(exams) ? exams : [])
    .filter((e) => e?.exam_id && isResit(e) && e.timetable_created !== false)
    .filter((e) => String(e.end_date || e.start_date || "").slice(0, 10) >= today)
    .sort((a, b) => String(a.start_date ?? "").localeCompare(String(b.start_date ?? "")));
}
