// Read-only helpers over the signed-in student returned by /auth/student/me.

export const toNumber = (v) => {
  const n = typeof v === "string" ? Number(v.replace(/,/g, "")) : Number(v);
  return Number.isFinite(n) ? n : null;
};

/** "Jane Student" from first/last name, else the stored name. */
export const getDisplayName = (user) =>
  [user?.first_name, user?.last_name].map((p) => String(p ?? "").trim()).filter(Boolean).join(" ") ||
  String(user?.name ?? "").trim();

/** "Software Engineering · Level 100" (either part may be missing). */
export const getAcademicLine = (user) =>
  [user?.specialty?.specialty_name, user?.level?.name ?? user?.specialty?.level?.name]
    .map((p) => String(p ?? "").trim())
    .filter(Boolean)
    .join(" · ");

/**
 * Tuition balance: { total, paid, owed, status } from the API's
 * tuition_summary, or summed from tuition_fees when only those are present.
 * null when the server sent neither (nothing reliable to show).
 */
export const getTuitionSummary = (user) => {
  const s = user?.tuition_summary;
  if (s && toNumber(s.owed) !== null) {
    const total = toNumber(s.total) ?? 0;
    const owed = toNumber(s.owed) ?? 0;
    const paid = toNumber(s.paid) ?? Math.max(0, total - owed);
    return { total, paid, owed, status: owed > 0 ? "owing" : "completed" };
  }
  const fees = Array.isArray(user?.tuition_fees) ? user.tuition_fees : null;
  if (fees && fees.every((f) => toNumber(f?.amount_left) !== null)) {
    const total = fees.reduce((sum, f) => sum + (toNumber(f.tution_fee_total) ?? 0), 0);
    const owed = fees.reduce((sum, f) => sum + (toNumber(f.amount_left) ?? 0), 0);
    return { total, paid: Math.max(0, total - owed), owed, status: owed > 0 ? "owing" : "completed" };
  }
  return null;
};

/** The school's currency as students read it ("XAF" -> "FCFA"). */
export const getCurrencyLabel = (user) => {
  const code = String(user?.schoolbranches?.school?.country?.currency ?? "").trim();
  if (!code || /^(xaf|xof|fcfa|cfa)$/i.test(code)) return "FCFA";
  return code.toUpperCase();
};

/** 25000 -> "25,000" */
export const formatAmount = (value) =>
  Math.round(toNumber(value) ?? 0)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");
