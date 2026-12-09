// Placeholder data for the Resits screen, shaped exactly like the backend
// responses (the `data` of each endpoint), so wiring the API in only means
// replacing these constants with the fetched data. utils/resitData.js turns
// them into what the screen shows.

// One record per resit, with every field the detail endpoint returns:
// GET student-resit/resits/{resitId} (ResitService::getStudentResitDetails)
const student = { student_name: "Jane Student", student_username: "jane.student" };
const level100 = { specialty_name: "Software Engineering", level_name: "Level 100", level_number: 100 };

const detail = (id, course_code, course_title, course_credit, semester, fee, payments, extra = {}) => {
  const paid = payments.reduce((sum, p) => sum + p.amount, 0);
  return {
    id,
    ...student,
    course_title,
    course_code,
    course_credit,
    exam_name: semester === "first semester" ? "First Semester Examination" : "Second Semester Examination",
    semester,
    academic_year: "2025/2026",
    ...level100,
    resit_fee: fee,
    amount_paid: paid,
    balance: Math.max(fee - paid, 0),
    payment_status: paid >= fee ? "paid" : "unpaid",
    transactions: payments.length,
    last_paid_at: payments.length ? payments[payments.length - 1].at : null,
    attempts: 1,
    is_carry_over: false,
    resit_score: null,
    resit_grade: null,
    resit_grade_status: null,
    created_at: "2026-07-20T09:00:00.000000Z",
    updated_at: payments.length ? payments[payments.length - 1].at : "2026-07-20T09:00:00.000000Z",
    ...extra,
  };
};

const resitDetails = [
  detail("resit-mat101", "MAT101", "Calculus I", 3, "first semester", 3000, []),
  detail("resit-swe103", "SWE103", "Computer Architecture", 3, "first semester", 3000,
    [{ amount: 3000, at: "2026-08-04T10:12:00.000000Z" }],
    { resit_score: 12.5, resit_grade: "C", resit_grade_status: "passed" }),
  detail("resit-swe101", "SWE101", "Introduction to Programming", 4, "first semester", 3000,
    [{ amount: 1500, at: "2026-08-11T14:30:00.000000Z" }]),
  detail("resit-mat102", "MAT102", "Linear Algebra", 3, "second semester", 3000,
    [{ amount: 3000, at: "2026-08-18T08:45:00.000000Z" }]),
  detail("resit-phy101", "PHY101", "Physics for Computing", 3, "second semester", 5000,
    [{ amount: 2000, at: "2026-10-02T11:05:00.000000Z" }],
    { attempts: 2, is_carry_over: true, exam_name: "Second Semester Examination" }),
];

// The list endpoints only carry a summary of each resit.
const toListItem = (d) => ({
  id: d.id,
  course_title: d.course_title,
  course_code: d.course_code,
  amount: d.resit_fee,
  course_credit: d.course_credit,
  specialty_name: d.specialty_name,
  level_name: d.level_name,
  attempts: d.attempts,
  exam_name: d.exam_name,
  payment_status: d.payment_status,
});

// GET student-resit/student/{studentId}/resits (ResitService::getResitStudentId):
// carry-overs first, then the other resits grouped by their exam's semester.
const carryOvers = resitDetails.filter((d) => d.is_carry_over);
const bySemester = {};
resitDetails
  .filter((d) => !d.is_carry_over)
  .forEach((d) => (bySemester[d.semester] = [...(bySemester[d.semester] ?? []), d]));

export const studentResitsResponse = [
  ...(carryOvers.length
    ? [{ type: "Carry Over", typeId: "type-carry-over", resits: carryOvers.map(toListItem) }]
    : []),
  ...Object.entries(bySemester).map(([semester, rows]) => ({
    type: `${semester} Resit`,
    typeId: `type-${semester.replace(/\s+/g, "-")}`,
    resits: rows.map(toListItem),
  })),
];

// GET student-resit/resits/{resitId}, keyed by resit id.
export const resitDetailsResponses = Object.fromEntries(resitDetails.map((d) => [d.id, d]));
