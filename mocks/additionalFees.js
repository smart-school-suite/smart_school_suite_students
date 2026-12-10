// Placeholder data for the Additional Fees screen, shaped exactly like the
// backend: the `data` of
//   GET additional-fees/student/additional-fees/status/{unpaid|due|paid}
// (AdditionalFeeService::getStudentAdditionalFees): AdditionalFees rows with
// their `fee_category`. `amount` is a decimal string and `due_date` a date.
// Dates are relative to today so the screen always has something due soon.

const DAY = 24 * 60 * 60 * 1000;
const day = (offset) => {
  const d = new Date(Date.now() + offset * DAY);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const stamp = (offset) => new Date(Date.now() + offset * DAY).toISOString();

const BRANCH = "branch-1";
const STUDENT = "stu-1";
const SPECIALTY = "spec-swe";

const category = (id, title, description) => ({
  id,
  title,
  description,
  status: "active",
  school_branch_id: BRANCH,
  created_at: stamp(-200),
  updated_at: stamp(-200),
});

const CATEGORIES = {
  idCard: category("cat-id", "Student ID Card", "Replacement or first issue of the student identity card."),
  lab: category("cat-lab", "Laboratory Fee", "Consumables and equipment for practical sessions."),
  library: category("cat-lib", "Library Fine", "Charged for books returned after their due date."),
  trip: category("cat-trip", "Field Trip", "Transport and entry for department field trips."),
  sports: category("cat-sport", "Sports & Clubs", "Inter-department games, kits and club activities."),
  graduation: category("cat-grad", "Graduation Gown", "Gown and cap hire for the graduation ceremony."),
};

const fee = (id, cat, reason, amount, status, dueOffset, billedOffset, updatedOffset = billedOffset) => ({
  id,
  reason,
  amount: amount.toFixed(2),
  status,
  school_branch_id: BRANCH,
  specialty_id: SPECIALTY,
  student_id: STUDENT,
  due_date: dueOffset === null ? null : day(dueOffset),
  additionalfee_category_id: cat.id,
  created_at: stamp(billedOffset),
  updated_at: stamp(updatedOffset),
  fee_category: cat,
});

export const additionalFeesResponses = {
  unpaid: [
    fee("af-1", CATEGORIES.lab, "Networks lab practicals, first semester: cables, connectors and router time.", 15000, "unpaid", 3, -6),
    fee("af-2", CATEGORIES.trip, "Visit to the national telecom data centre in Douala, including transport and lunch.", 12500, "unpaid", 12, -4),
    fee("af-3", CATEGORIES.idCard, "Replacement for a lost student ID card.", 5000, "unpaid", null, -1),
  ],
  due: [
    fee("af-4", CATEGORIES.library, "“Computer Networking: A Top-Down Approach” returned 14 days late.", 2800, "due", -5, -20),
  ],
  paid: [
    fee("af-5", CATEGORIES.sports, "Inter-department games kit and registration.", 7500, "paid", -30, -60, -34),
    fee("af-6", CATEGORIES.idCard, "First issue of the student ID card.", 5000, "paid", -90, -120, -101),
  ],
};
