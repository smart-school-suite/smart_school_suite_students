// The exam PDFs the app makes on the phone, as HTML for expo-print:
//
//   formBHtml(formB)          GET exam/student/{id}/exam/{examId}/form-b
//   timetableHtml(timetable)  GET exam-timetable/student/{id}/exam/{examId}/timetable
//
// Everything comes from the API (the database); nothing is typed in here.
// No pictures: the student's profile photo is left out on purpose. Plain
// functions (only the i18n/t import), so they can be tested in Node. The
// labels follow the app's language; what comes from the API is printed as is.

import { currentLanguage, t, tn } from "../i18n/t";

const BRAND = "#0EA7E9";

/** Text made safe to put in HTML. */
export const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const text = (value, fallback = "—") => {
  const s = String(value ?? "").trim();
  return s ? escapeHtml(s) : fallback;
};

const NAMES = {
  en: {
    months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    weekdays: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  },
  fr: {
    months: ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."],
    weekdays: ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."],
  },
};
const names = () => NAMES[currentLanguage()] ?? NAMES.en;

/** "2026-12-14" -> "14 Dec 2026" (with the weekday: "Mon 14 Dec 2026"). */
export function formatDay(key, withWeekday = false) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(key ?? ""));
  if (!m) return "";
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return `${withWeekday ? `${names().weekdays[d.getDay()]} ` : ""}${d.getDate()} ${names().months[d.getMonth()]} ${d.getFullYear()}`;
}

/** "13:05" -> "1:05 PM". */
export function formatTime(hhmm) {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(hhmm ?? ""));
  if (!m) return "";
  const h = Number(m[1]);
  if (currentLanguage() === "fr") return `${String(h).padStart(2, "0")}:${m[2]}`;
  return `${h % 12 || 12}:${m[2]} ${h < 12 ? "AM" : "PM"}`;
}

const period = (exam) => {
  const start = formatDay(exam?.start_date);
  const end = formatDay(exam?.end_date);
  if (start && end) return start === end ? start : `${start} – ${end}`;
  return start || end;
};

/** "Form-B_First-Semester-Exam_Jane-Doe.pdf" */
export function pdfFileName(kind, ...parts) {
  const slug = (s) =>
    String(s ?? "")
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^A-Za-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  return `${[kind, ...parts].map(slug).filter(Boolean).join("_") || "document"}.pdf`;
}

const STYLES = `
  @page { size: A4; margin: 18mm 16mm; }
  * { box-sizing: border-box; }
  body { font-family: -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #18181b; font-size: 11pt; margin: 0; }
  header { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; padding-bottom: 10px; border-bottom: 3px solid ${BRAND}; }
  .school { font-size: 16pt; font-weight: 700; }
  .muted { color: #52525b; font-size: 9.5pt; }
  .doc { text-align: right; }
  .doc-title { font-size: 18pt; font-weight: 800; color: ${BRAND}; letter-spacing: 0.5px; }
  h2 { font-size: 11pt; text-transform: uppercase; letter-spacing: 0.8px; color: #3f3f46; margin: 18px 0 8px; }
  .details { width: 100%; border-collapse: collapse; }
  .details td { padding: 5px 8px; border: 1px solid #e4e4e7; vertical-align: top; width: 25%; }
  .details td.label { background: #f4f4f5; color: #52525b; font-size: 9pt; font-weight: 600; text-transform: uppercase; letter-spacing: 0.4px; }
  table.list { width: 100%; border-collapse: collapse; margin-top: 4px; }
  table.list th { background: ${BRAND}; color: #fff; text-align: left; font-size: 9.5pt; padding: 7px 8px; }
  table.list td { padding: 7px 8px; border-bottom: 1px solid #e4e4e7; }
  table.list tr:nth-child(even) td { background: #f8fafc; }
  table.list .num { text-align: right; white-space: nowrap; }
  table.list .narrow { width: 1%; white-space: nowrap; }
  table.list tfoot td { font-weight: 700; border-top: 2px solid #18181b; background: #fff; }
  .empty { padding: 18px; text-align: center; color: #71717a; border: 1px dashed #d4d4d8; }
  .signatures { display: flex; gap: 40px; margin-top: 48px; }
  .signatures div { flex: 1; border-top: 1px solid #18181b; padding-top: 6px; font-size: 9.5pt; color: #3f3f46; }
  footer { margin-top: 28px; font-size: 8.5pt; color: #71717a; }
`;

const page = (title, body) =>
  `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>${STYLES}</style></head><body>${body}</body></html>`;

const header = (school, docTitle, subtitle) => `
  <header>
    <div>
      <div class="school">${text(school?.name, "")}</div>
      <div class="muted">${[school?.branch, school?.address].filter(Boolean).map(escapeHtml).join(" · ")}</div>
      <div class="muted">${[school?.phone, school?.email].filter(Boolean).map(escapeHtml).join(" · ")}</div>
    </div>
    <div class="doc">
      <div class="doc-title">${escapeHtml(docTitle)}</div>
      <div class="muted">${subtitle}</div>
    </div>
  </header>`;

/** Label/value pairs as a two-pairs-per-row table. */
const detailsTable = (pairs) => {
  const rows = [];
  for (let i = 0; i < pairs.length; i += 2) {
    const cells = pairs
      .slice(i, i + 2)
      .map(([label, value]) => `<td class="label">${escapeHtml(t(label))}</td><td>${text(value)}</td>`)
      .join("");
    rows.push(`<tr>${cells}${pairs.length - i === 1 ? "<td></td><td></td>" : ""}</tr>`);
  }
  return `<table class="details">${rows.join("")}</table>`;
};

const generated = (iso) => {
  const d = iso ? new Date(iso) : new Date();
  const ok = !Number.isNaN(d.getTime());
  return ok ? `${d.getDate()} ${names().months[d.getMonth()]} ${d.getFullYear()}, ${formatTime(`${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`)}` : "";
};

/**
 * Form B: the school, the student's details (no photo), then the courses
 * they write in this exam (code, title, credit) with the total credit.
 */
export function formBHtml(formB) {
  const s = formB?.student ?? {};
  const exam = formB?.exam ?? {};
  const courses = Array.isArray(formB?.courses) ? formB.courses : [];
  const name = s.name || [s.first_name, s.last_name].filter(Boolean).join(" ");
  const total = Number.isFinite(Number(formB?.total_credit))
    ? Number(formB.total_credit)
    : courses.reduce((sum, c) => sum + (Number(c?.course_credit) || 0), 0);

  const rows = courses
    .map(
      (c, i) => `<tr>
        <td class="narrow">${i + 1}</td>
        <td class="narrow">${text(c?.course_code)}</td>
        <td>${text(c?.course_title)}</td>
        <td class="num">${text(c?.course_credit, "0")}</td>
      </tr>`,
    )
    .join("");

  const body = `
    ${header(formB?.school, t("FORM B"), `${text(exam.exam_name, t("Exam"))}${exam.academic_year ? ` · ${escapeHtml(exam.academic_year)}` : ""}`)}
    <h2>${t("Student details")}</h2>
    ${detailsTable([
      ["Full name", name],
      ["Username", s.username],
      ["Gender", s.gender],
      ["Date of birth", formatDay(s.date_of_birth)],
      ["Email", s.email],
      ["Phone", s.phone],
      ["Department", s.department],
      ["Specialty", s.specialty],
      ["Level", s.level],
      ["Batch", s.batch],
      ["Academic year", s.academic_year || exam.academic_year],
      ["Semester", exam.semester],
    ])}
    <h2>${t("Exam")}</h2>
    ${detailsTable([
      ["Exam", exam.exam_name],
      ["Exam period", period(exam)],
    ])}
    <h2>${t("Courses registered for this exam")}</h2>
    ${
      courses.length
        ? `<table class="list">
            <thead><tr><th class="narrow">#</th><th class="narrow">${t("Course code")}</th><th>${t("Course title")}</th><th class="num">${t("Credit")}</th></tr></thead>
            <tbody>${rows}</tbody>
            <tfoot><tr><td colspan="3">${tn(courses.length, "Total credit ({0} course)", "Total credit ({0} courses)")}</td><td class="num">${total}</td></tr></tfoot>
          </table>`
        : `<div class="empty">${t("No courses are registered for this exam yet.")}</div>`
    }
    <div class="signatures"><div>${t("Student's signature")}</div><div>${t("Head of department")}</div><div>${t("Registrar's stamp")}</div></div>
    <footer>${t("Generated from your school records on {0}.", [escapeHtml(generated(formB?.generated_at))])}</footer>`;

  return page(t("Form B – {0}", [name || t("Student")]), body);
}

/**
 * The exam timetable as a table: date, time, course, credit and hall.
 * `studentName` and `school` ({ name, branch, address, phone, email }) come
 * from the signed-in student's record.
 */
export function timetableHtml(timetable, { studentName, school } = {}) {
  const exam = timetable?.exam ?? {};
  const resit = String(exam.exam_kind ?? "").toLowerCase() === "resit";
  const slots = (Array.isArray(timetable?.slots) ? timetable.slots : [])
    .slice()
    .sort((a, b) => `${a?.date} ${a?.start_time}`.localeCompare(`${b?.date} ${b?.start_time}`));
  let lastDate = null;
  const rows = slots
    .map((s) => {
      const showDate = s?.date !== lastDate;
      lastDate = s?.date;
      const halls = Array.isArray(s?.halls) ? s.halls.filter(Boolean).join(" / ") : "";
      return `<tr>
        <td class="narrow">${showDate ? escapeHtml(formatDay(s?.date, true)) : ""}</td>
        <td class="narrow">${escapeHtml(formatTime(s?.start_time))} – ${escapeHtml(formatTime(s?.end_time))}</td>
        <td class="narrow">${text(s?.course_code)}</td>
        <td>${text(s?.course_title)}</td>
        <td class="num">${text(s?.course_credit, "0")}</td>
        <td>${text(halls)}</td>
      </tr>`;
    })
    .join("");

  const body = `
    ${header(school, resit ? t("RESIT TIMETABLE") : t("EXAM TIMETABLE"), `${text(exam.exam_name, resit ? t("Resit") : t("Exam"))}${exam.academic_year ? ` · ${escapeHtml(exam.academic_year)}` : ""}`)}
    ${detailsTable([
      ["Student", studentName],
      [resit ? "Resit period" : "Exam period", period(exam)],
      ["Specialty", exam.specialty_name],
      ["Level", exam.level_name],
      ["Semester", exam.semester],
      ["Papers", String(slots.length)],
    ])}
    <h2>${t("Papers")}</h2>
    ${
      slots.length
        ? `<table class="list"><thead><tr><th class="narrow">${t("Date")}</th><th class="narrow">${t("Time")}</th><th class="narrow">${t("Code")}</th><th>${t("Course")}</th><th class="num">${t("Credit")}</th><th>${t("Hall")}</th></tr></thead><tbody>${rows}</tbody></table>`
        : `<div class="empty">${resit ? t("The timetable for this resit has not been published yet.") : t("The timetable for this exam has not been published yet.")}</div>`
    }
    <footer>${t("Generated from your school records on {0}.", [escapeHtml(generated())])}</footer>`;

  return page(t("{0} timetable", [exam.exam_name || (resit ? t("Resit") : t("Exam"))]), body);
}
