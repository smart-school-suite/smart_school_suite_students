import assert from "node:assert/strict";
import test from "node:test";
import { escapeHtml, formBHtml, formatDay, formatTime, pdfFileName, timetableHtml } from "./examDocuments.mjs";
import { examRangeLabel, examWindow, inExamPeriod, msToNextSwap, papersOn, toExamPapers } from "./examTimetable.mjs";

// As GET exam-timetable/student/{id}/exam/{examId}/timetable sends them (out of order on purpose).
const SLOTS = [
  { id: "p3", date: "2026-12-16", start_time: "13:00", end_time: "15:00", course_title: "Algorithms", course_code: "SWE203", course_credit: 3, halls: [], invigilators: [] },
  { id: "p1", date: "2026-12-14", start_time: "08:00", end_time: "11:00", course_title: "Data Structures", course_code: "SWE201", course_credit: 4, halls: ["Amphi 300", "Hall B"], invigilators: [{ id: "t1", name: "Dr. Ada" }] },
  { id: "p2", date: "2026-12-14", start_time: "13:30", end_time: "15:00", course_title: "French", course_code: "GEN201", course_credit: 2 },
  { id: "bad", date: "soon", start_time: "08:00", end_time: "10:00" },
];

test("exam papers are sorted, shaped like lectures and grouped by day", () => {
  const papers = toExamPapers(SLOTS);
  assert.deepEqual(papers.map((p) => p.id), ["p1", "p2", "p3"]);
  assert.equal(papers[0].hall_name, "Amphi 300 / Hall B");
  assert.equal(papers[0].teacher_name, "Dr. Ada");
  assert.equal(papers[0].minutes, 180);
  assert.equal(papers[1].hall_name, "");
  assert.deepEqual(papersOn(papers, "2026-12-14").map((p) => p.id), ["p1", "p2"]);
  assert.deepEqual(papersOn(papers, new Date(2026, 11, 16)).map((p) => p.id), ["p3"]);
  assert.deepEqual(toExamPapers(null), []);
});

test("the exam period runs from the first exam day to the end of the last paper", () => {
  const period = examWindow(toExamPapers(SLOTS));
  assert.equal(period.start.getTime(), new Date(2026, 11, 14, 0, 0).getTime());
  assert.equal(period.end.getTime(), new Date(2026, 11, 16, 15, 0).getTime());
  assert.equal(examRangeLabel(period), "14 – 16 Dec");
  assert.equal(examWindow([]), null);

  const at = (d, h, m = 0) => new Date(2026, 11, d, h, m);
  assert.equal(inExamPeriod(period, at(13, 23, 59)), false);
  assert.equal(inExamPeriod(period, at(14, 0, 0)), true);
  assert.equal(inExamPeriod(period, at(15, 12)), true); // a revision day in between
  assert.equal(inExamPeriod(period, at(16, 14, 59)), true);
  assert.equal(inExamPeriod(period, at(16, 15, 0)), false);

  // Home swaps at exactly these moments.
  assert.equal(msToNextSwap(period, at(13, 23, 0)), 60 * 60 * 1000);
  assert.equal(msToNextSwap(period, at(16, 14, 0)), 60 * 60 * 1000);
  assert.equal(msToNextSwap(period, at(16, 16, 0)), null);
  assert.equal(msToNextSwap(null, at(1, 1)), null);
});

const FORM_B = {
  student: {
    name: "Jane <Doe>",
    username: "jane🌻",
    gender: "Female",
    date_of_birth: "2004-05-17",
    email: "jane@example.com",
    specialty: "Software Engineering",
    level: "Level 200",
    department: "Computing",
    academic_year: "2026/2027",
    avatar: "https://example.com/me.jpg",
  },
  school: { name: "Bright Future University", branch: "Main Campus", address: "Molyko, Buea" },
  exam: { exam_name: "First Semester Exam", semester: "First Semester", start_date: "2026-12-14", end_date: "2026-12-16" },
  courses: [
    { course_code: "GEN201", course_title: "French", course_credit: 2 },
    { course_code: "SWE201", course_title: "Data Structures", course_credit: 4 },
  ],
  total_credit: 6,
  generated_at: "2026-12-09T09:00:00+01:00",
};

test("Form B has the student's details, the courses and the total credit, but no photo", () => {
  const html = formBHtml(FORM_B);
  assert.match(html, /FORM B/);
  assert.match(html, /Bright Future University/);
  assert.match(html, /Jane &lt;Doe&gt;/, "text is escaped");
  assert.doesNotMatch(html, /<Doe>/);
  for (const text of ["jane🌻", "Software Engineering", "Level 200", "Computing", "17 May 2004", "First Semester Exam", "14 Dec 2026 – 16 Dec 2026"]) {
    assert.ok(html.includes(text), text);
  }
  assert.match(html, /<td class="narrow">GEN201<\/td>\s*<td>French<\/td>\s*<td class="num">2<\/td>/);
  assert.match(html, /Total credit \(2 courses\)<\/td><td class="num">6</);
  assert.doesNotMatch(html, /<img|me\.jpg|avatar/i, "no profile picture");
  assert.match(formBHtml({ ...FORM_B, courses: [] }), /No courses are registered/);
});

test("the timetable PDF lists every paper by day", () => {
  const html = timetableHtml({ exam: FORM_B.exam, slots: SLOTS.slice(0, 3) }, { studentName: "Jane Doe", school: FORM_B.school });
  assert.match(html, /EXAM TIMETABLE/);
  assert.ok(html.indexOf("Data Structures") < html.indexOf("French") && html.indexOf("French") < html.indexOf("Algorithms"));
  assert.match(html, /Mon 14 Dec 2026/);
  assert.equal(html.split("Mon 14 Dec 2026").length - 1, 1, "the date shows once per day");
  assert.match(html, /8:00 AM – 11:00 AM/);
  assert.match(html, /Amphi 300 \/ Hall B/);
  assert.match(timetableHtml({ exam: {}, slots: [] }), /not been published/);
});

test("small formatting helpers", () => {
  assert.equal(escapeHtml(`<a href="x">'&'</a>`), "&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;");
  assert.equal(formatDay("2026-12-14", true), "Mon 14 Dec 2026");
  assert.equal(formatDay("nope"), "");
  assert.equal(formatTime("00:05"), "12:05 AM");
  assert.equal(formatTime("13:30"), "1:30 PM");
  assert.equal(pdfFileName("Form-B", "First Semester Exam", "Jöhn O'Neil"), "Form-B_First-Semester-Exam_John-O-Neil.pdf");
  assert.equal(pdfFileName("", ""), "document.pdf");
});

test("resits go to the resit timetable, and the Resit tab lists the ones still to come", async () => {
  const { isResit, timetablePath, upcomingResits } = await import("./examTimetable.mjs");
  assert.equal(isResit({ exam_kind: "resit" }), true);
  assert.equal(isResit({ exam_kind: "exam", exam_name: "Resit-like name" }), false);
  assert.equal(isResit({ exam_name: "First Semester Resit" }), true);
  assert.equal(timetablePath("r 1", true), "/exam/resit-timetable/r%201");
  assert.equal(timetablePath("e1", false), "/exam/exam-timetable/e1");
  const exams = [
    { exam_id: "e1", exam_kind: "exam", start_date: "2027-01-02", end_date: "2027-01-05" },
    { exam_id: "r-old", exam_kind: "resit", start_date: "2026-06-01", end_date: "2026-06-03" },
    { exam_id: "r-late", exam_kind: "resit", start_date: "2027-03-01", end_date: "2027-03-02" },
    { exam_id: "r-now", exam_kind: "resit", start_date: "2026-12-14", end_date: "2026-12-16" },
    { exam_id: "r-none", exam_kind: "resit", start_date: "2027-02-01", end_date: "2027-02-02", timetable_created: false },
  ];
  assert.deepEqual(
    upcomingResits(exams, new Date(2026, 11, 15)).map((e) => e.exam_id),
    ["r-now", "r-late"],
  );
});

test("a resit's timetable PDF says resit", async () => {
  const html = timetableHtml({ exam: { exam_name: "Resit 2027", exam_kind: "resit" }, slots: [] });
  assert.match(html, /RESIT TIMETABLE/);
  assert.match(html, /Resit period/);
  assert.doesNotMatch(html, /EXAM TIMETABLE/);
});
