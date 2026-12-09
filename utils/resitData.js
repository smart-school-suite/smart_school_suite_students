// Turns backend responses (see mocks/resits.js for their shapes) into what
// the Resits screen shows. Every function tolerates missing or partial data.
import { semesterLabel } from "./courseData";

const num = (v) => {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "string" ? Number(v.replace(/,/g, "")) : Number(v);
  return Number.isFinite(n) ? n : null;
};

/** "paid" when nothing is left, "partial" when some is paid, otherwise "unpaid". */
const paymentState = (status, fee, paid) => {
  if (String(status ?? "").toLowerCase() === "paid" || (fee > 0 && paid >= fee)) return "paid";
  return paid > 0 ? "partial" : "unpaid";
};

/** "first semester Resit" -> "first semester" */
const semesterFromType = (type) => String(type ?? "").replace(/\s*resit\s*$/i, "").trim();

/**
 * Student resits (grouped list) + resit details -> one flat list:
 * [{ id, code, title, credit, examName, semester, academicYear, specialty, level,
 *    fee, paid, balance, status, transactions, lastPaidAt, attempts, isCarryOver,
 *    score, grade, gradeStatus }]
 */
export function toResits(groups, detailsById = {}) {
  const out = [];
  (Array.isArray(groups) ? groups : []).forEach((group) => {
    const groupIsCarryOver = /carry\s*over/i.test(String(group?.type ?? ""));
    (Array.isArray(group?.resits) ? group.resits : []).forEach((r) => {
      if (!r?.id) return;
      const d = detailsById?.[r.id] ?? {};
      const fee = num(d.resit_fee) ?? num(r.amount) ?? 0;
      const paid = num(d.amount_paid) ?? (String(r.payment_status).toLowerCase() === "paid" ? fee : 0);
      const balance = num(d.balance) ?? Math.max(fee - paid, 0);
      out.push({
        id: r.id,
        code: r.course_code ?? d.course_code ?? "",
        title: r.course_title ?? d.course_title ?? "Unknown course",
        credit: num(r.course_credit) ?? num(d.course_credit) ?? 0,
        examName: r.exam_name ?? d.exam_name ?? "Resit exam",
        semester: semesterLabel(d.semester ?? (groupIsCarryOver ? null : semesterFromType(group.type))),
        academicYear: d.academic_year ?? null,
        specialty: r.specialty_name ?? d.specialty_name ?? null,
        level: r.level_name ?? d.level_name ?? null,
        fee,
        paid,
        balance,
        status: paymentState(d.payment_status ?? r.payment_status, fee, paid),
        transactions: num(d.transactions) ?? 0,
        lastPaidAt: d.last_paid_at ?? null,
        attempts: num(r.attempts) ?? num(d.attempts) ?? 1,
        isCarryOver: d.is_carry_over ?? groupIsCarryOver,
        score: num(d.resit_score),
        grade: d.resit_grade ?? null,
        gradeStatus: d.resit_grade_status ?? null,
      });
    });
  });
  return out;
}

/** Sections in display order: one per semester, then carry-overs. */
export function toResitSections(resits) {
  const sections = [];
  const find = (id) => sections.find((s) => s.id === id);
  resits.forEach((r) => {
    const id = r.isCarryOver ? "carry-over" : r.semester;
    let section = find(id);
    if (!section) {
      section = { id, title: r.isCarryOver ? "Carry-overs" : r.semester, isCarryOver: r.isCarryOver, resits: [] };
      sections.push(section);
    }
    section.resits.push(r);
  });
  return sections.sort((a, b) => Number(a.isCarryOver) - Number(b.isCarryOver) || a.title.localeCompare(b.title));
}

/** Tabs: "All", one per section, with counts. */
export const toResitTabs = (sections) => [
  { id: "all", label: "All", count: sections.reduce((sum, s) => sum + s.resits.length, 0) },
  ...sections.map((s) => ({ id: s.id, label: s.title, count: s.resits.length })),
];

/** Totals for a set of resits. */
export const resitTotals = (resits) => ({
  count: resits.length,
  fee: resits.reduce((sum, r) => sum + r.fee, 0),
  paid: resits.reduce((sum, r) => sum + Math.min(r.paid, r.fee), 0),
  balance: resits.reduce((sum, r) => sum + r.balance, 0),
  settled: resits.filter((r) => r.status === "paid").length,
});
