// Turns registration fee rows (see mocks/registrationFees.js for their shape)
// into what the Registration fees screen shows. Tolerates missing data.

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
 * Rows -> [{ id, title, amount, state, level, levelNumber, specialty, billedAt, paidAt }],
 * the latest level first.
 */
export function toRegistrationFees(rows) {
  return (Array.isArray(rows) ? rows : [])
    .filter((r) => r && r.id)
    .map((r) => {
      const state = stateOf(r.status);
      return {
        id: String(r.id),
        title: r.level_name ?? "Registration fee",
        amount: num(r.amount) ?? 0,
        state,
        level: r.level_name ?? null,
        levelNumber: num(r.level_number),
        specialty: r.specialty_name ?? null,
        billedAt: date(r.created_at),
        // The row is updated when it is paid.
        paidAt: state === "paid" ? date(r.updated_at) : null,
      };
    })
    .sort((a, b) => (b.levelNumber ?? 0) - (a.levelNumber ?? 0) || (b.billedAt ?? 0) - (a.billedAt ?? 0));
}

/** What was billed, what is paid and what is left, and how many fees are still to pay. */
export function registrationTotals(fees) {
  const billed = fees.reduce((sum, f) => sum + f.amount, 0);
  const paid = fees.filter((f) => f.state === "paid").reduce((sum, f) => sum + f.amount, 0);
  const toPay = fees.filter((f) => f.state === "unpaid");
  return {
    billed,
    paid,
    outstanding: toPay.reduce((sum, f) => sum + f.amount, 0),
    toPay: toPay.length,
    settled: fees.filter((f) => f.state === "paid").length,
  };
}
