// Placeholder data for the Registration fees screen, shaped exactly like the
// backend's registration fee rows (RegistrationFeeResource, as
// GET registration-fees returns them), narrowed to one student. `amount` is
// a decimal string and `status` is "paid", "not paid" or "bad debt". The
// Level 200 payment matches the one in mocks/transactions.js. Dates are
// relative to today.

const DAY = 24 * 60 * 60 * 1000;
const at = (daysAgo) => new Date(Date.now() - daysAgo * DAY).toISOString();

const row = (id, level, levelNumber, status, billedDaysAgo, updatedDaysAgo) => ({
  id,
  status,
  amount: "25000.00",
  title: "Registration Fees",
  student_name: "Jane Student",
  level_name: level,
  level_number: levelNumber,
  specialty_name: "Software Engineering",
  created_at: at(billedDaysAgo),
  updated_at: at(updatedDaysAgo),
});

export const registrationFeesResponse = [
  row("reg-100", "Level 100", 100, "paid", 470, 455),
  row("reg-200", "Level 200", 200, "paid", 110, 96),
];
