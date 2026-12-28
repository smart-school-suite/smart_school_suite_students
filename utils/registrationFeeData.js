import { t } from "../i18n/t";
// Turns GET registration-fees/student/registration-fees (see
// mocks/registrationFees.js for its shape) into what the Registration fees
// screen shows. Tolerates missing data.

const num = (v) => {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "string" ? Number(v.replace(/,/g, "")) : Number(v);
  return Number.isFinite(n) ? n : null;
};
const date = (v) => {
  const d = v ? new Date(v) : null;
  return d && !Number.isNaN(d.getTime()) ? d : null;
};

/** "paid", "unpaid" or "writtenOff" (the school recorded it as a bad debt). */
const stateOf = (status) => {
  const s = String(status ?? "").toLowerCase().trim();
  if (s === "paid") return "paid";
  if (s === "bad debt") return "writtenOff";
  return "unpaid";
};

/**
 * The response (or its rows) -> [{ id, title, amount, amountPaid, state, level,
 * levelNumber, specialty, billedAt, paidAt }], the latest level first.
 */
export function toRegistrationFees(response) {
  const rows = Array.isArray(response) ? response : Array.isArray(response?.data) ? response.data : [];
  return rows
    .filter((r) => r && r.id)
    .map((r) => {
      const state = stateOf(r.status);
      return {
        id: String(r.id),
        title: r.level_name ?? t("Registration fee"),
        amount: num(r.amount) ?? 0,
        amountPaid: num(r.amount_paid) ?? (state === "paid" ? num(r.amount) ?? 0 : 0),
        state,
        level: r.level_name ?? null,
        levelNumber: num(r.level_number),
        specialty: r.specialty_name ?? null,
        billedAt: date(r.created_at),
        // When the last payment was recorded; older responses without it
        // fall back to the row's update, which happens when it is paid.
        paidAt: state === "paid" ? date(r.paid_at) ?? date(r.updated_at) : null,
      };
    })
    .sort((a, b) => (b.levelNumber ?? 0) - (a.levelNumber ?? 0) || (b.billedAt ?? 0) - (a.billedAt ?? 0));
}

/** What was billed, what is paid and what is left, and how many fees are still to pay. */
export function registrationTotals(fees) {
  const billed = fees.reduce((sum, f) => sum + f.amount, 0);
  const paid = fees.reduce((sum, f) => sum + (f.state === "paid" ? f.amount : Math.min(f.amountPaid ?? 0, f.amount)), 0);
  const toPay = fees.filter((f) => f.state === "unpaid");
  return {
    billed,
    paid,
    outstanding: toPay.reduce((sum, f) => sum + Math.max(f.amount - (f.amountPaid ?? 0), 0), 0),
    toPay: toPay.length,
    settled: fees.filter((f) => f.state === "paid").length,
  };
}
