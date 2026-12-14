// The student's registration fees, shaped exactly like
// GET registration-fees/student/registration-fees
// (RegistrationFeeService::getStudentRegistratonFees): RegistrationFeeResource
// rows, newest first, with `amount_paid` and `paid_at` (the last payment).
// `status` is "paid", "not paid" or "bad debt". The Level 200 payment matches
// the one in mocks/transactions.js. Dates are relative to today. Used by the
// e2e mock server; the app reads the API.

const DAY = 24 * 60 * 60 * 1000;
const at = (daysAgo) => new Date(Date.now() - daysAgo * DAY).toISOString();

const row = (id, level, levelNumber, status, billedDaysAgo, paidDaysAgo) => ({
  id,
  status,
  amount: 25000,
  title: "Registration Fees",
  student_name: "Jane Student",
  level_name: level,
  level_number: levelNumber,
  specialty_name: "Software Engineering",
  amount_paid: paidDaysAgo === null ? 0 : 25000,
  paid_at: paidDaysAgo === null ? null : at(paidDaysAgo),
  created_at: at(billedDaysAgo),
  updated_at: at(paidDaysAgo ?? billedDaysAgo),
});

export const registrationFeesResponse = {
  status: "success",
  message: "Student Registration Fees Fetched Successfully",
  data: [row("reg-200", "Level 200", 200, "paid", 110, 96), row("reg-100", "Level 100", 100, "paid", 470, 455)],
};
