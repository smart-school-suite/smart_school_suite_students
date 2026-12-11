// Placeholder data for the Tuition fee screen, shaped exactly like the
// backend: the `data` of GET fee-schedule/payment-schedule/student
// (TuitionFeeScheduleService::getStudentFeeSchedule). One entry per level the
// student was billed for, lowest first, each with its tuition fee records
// (progress per academic year) and its installment slots (progress per
// installment, derived by TuitionFeeProgressService).
//
// Level 200 matches the tuition payments in mocks/transactions.js: 50,000
// 70 days ago, 50,000 38 days ago and 75,000 2 days ago. Dates are relative
// to today.

const DAY = 24 * 60 * 60 * 1000;
const day = (offset) => {
  const d = new Date(Date.now() + offset * DAY);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const INSTALLMENTS = {
  first: { id: "inst-1", name: "First Installment", count: 1 },
  second: { id: "inst-2", name: "Second Installment", count: 2 },
  third: { id: "inst-3", name: "Third Installment", count: 3 },
};

const slot = (id, inst, dueOffset, percentage, expected, paid, gramification, isOverdue, fee) => {
  const left = Math.max(0, expected - paid);
  return {
    slot_id: id,
    installment: inst.name,
    installment_id: inst.id,
    installment_count: inst.count,
    due_date: day(dueOffset),
    fee_percentage: percentage,
    expected_amount: expected,
    amount_paid: paid,
    amount_left: left,
    percentage_paid: expected > 0 ? Math.round((paid / expected) * 10000) / 100 : 100,
    status: left <= 0 ? "completed" : paid > 0 ? "inprogress" : "unpaid",
    gramification,
    is_overdue: isOverdue,
    tuition_fee_id: fee.tuition_fee_id,
    school_academic_year_id: fee.school_academic_year_id,
  };
};

const fee = (id, yearId, specialtyId, total, paid, academicYear) => ({
  tuition_fee_id: id,
  school_academic_year_id: yearId,
  specialty_id: specialtyId,
  tuition_fee_total: total,
  amount_paid: paid,
  amount_left: Math.max(0, total - paid),
  percentage_paid: total > 0 ? Math.round(Math.min(100, (paid / total) * 100) * 100) / 100 : 100,
  academic_year: academicYear,
});

const level100Fee = fee("tf-100", "say-2025", "spec-swe-100", 230000, 230000, "2025/2026");
const level200Fee = fee("tf-200", "say-2026", "spec-swe-200", 250000, 175000, "2026/2027");

export const studentFeeScheduleResponse = {
  status: "success",
  message: "Student Fee Schedule Fetched Successfully",
  data: [
    {
      level_id: "lvl-100",
      level_name: "Level 100 - Level One",
      tuition_fees: [level100Fee],
      installment_slots: [
        slot("slot-100-1", INSTALLMENTS.first, -420, 50, 115000, 115000, "paypunctual", false, level100Fee),
        slot("slot-100-2", INSTALLMENTS.second, -330, 30, 69000, 69000, "paypunctual", false, level100Fee),
        slot("slot-100-3", INSTALLMENTS.third, -240, 20, 46000, 46000, "late", false, level100Fee),
      ],
    },
    {
      level_id: "lvl-200",
      level_name: "Level 200 - Level Two",
      tuition_fees: [level200Fee],
      installment_slots: [
        slot("slot-200-1", INSTALLMENTS.first, -30, 40, 100000, 100000, "paypunctual", false, level200Fee),
        slot("slot-200-2", INSTALLMENTS.second, -10, 30, 75000, 75000, "late", false, level200Fee),
        slot("slot-200-3", INSTALLMENTS.third, 35, 30, 75000, 0, "pending", false, level200Fee),
      ],
    },
  ],
  errors: null,
};
