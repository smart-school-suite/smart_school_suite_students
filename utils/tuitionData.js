// Turns GET fee-schedule/payment-schedule/student (see mocks/tuition.js) into
// what the Tuition fee screen shows. The server already derives each
// installment's progress: payments go to installments in due date order, and
// a completed installment is "paypunctual" when the payment that completed it
// was made by its due date, "late" otherwise.

import { asArray } from "./safe";
import { toNumber } from "./student";
import { dateLocale, t, tn } from "../i18n/t";

const DAY = 24 * 60 * 60 * 1000;
const SOON_DAYS = 14;

// "2026-12-20" is a local calendar date (new Date() would read it as UTC).
const parseDay = (value) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value ?? ""));
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
};
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const num = (v) => toNumber(v) ?? 0;

/** "Level 200 - Level Two" -> { short: "Level 200", name: "Level Two" }. */
export function levelLabel(raw) {
  const text = String(raw ?? "").trim();
  const [short, ...rest] = text.split(" - ");
  const name = rest.join(" - ").trim();
  return { short: short.trim() || t("Level"), name: name && name !== short.trim() ? name : null };
}

/**
 * One installment slot -> { id, name, number, dueDate, daysLeft, share,
 * expected, paid, left, percent, state, academicYear }. `state` is what the
 * student needs to know:
 *   "onTime"  paid in full by its due date
 *   "late"    paid in full, after its due date
 *   "overdue" not paid in full and past its due date
 *   "partial" partly paid, not yet due
 *   "soon"    unpaid, due within two weeks
 *   "upcoming" unpaid, due later (or with no due date)
 */
export function toInstallment(raw, academicYear = null, now = new Date()) {
  const dueDate = parseDay(raw?.due_date);
  const expected = num(raw?.expected_amount);
  const paid = num(raw?.amount_paid);
  const left = Math.max(0, toNumber(raw?.amount_left) ?? expected - paid);
  const completed = raw?.status === "completed" || left <= 0.001;
  const daysLeft = dueDate ? Math.round((dueDate - startOfDay(now)) / DAY) : null;
  const overdue = !completed && (raw?.is_overdue === true || (daysLeft !== null && daysLeft < 0));

  let state = "upcoming";
  if (completed) state = raw?.gramification === "late" ? "late" : "onTime";
  else if (overdue) state = "overdue";
  else if (paid > 0) state = "partial";
  else if (daysLeft !== null && daysLeft <= SOON_DAYS) state = "soon";

  const percent = toNumber(raw?.percentage_paid) ?? (expected > 0 ? (paid / expected) * 100 : 100);
  return {
    id: String(raw?.slot_id ?? `${raw?.installment_id}-${raw?.due_date}`),
    name: String(raw?.installment ?? "").trim() || t("Installment"),
    number: toNumber(raw?.installment_count),
    dueDate,
    daysLeft,
    share: toNumber(raw?.fee_percentage),
    expected,
    paid,
    left: completed ? 0 : left,
    percent: Math.max(0, Math.min(100, percent)),
    completed,
    state,
    academicYear,
  };
}

/**
 * The response -> one entry per level, lowest first:
 * { id, short, name, academicYears, total, paid, left, percent, installments,
 *   completed, onTime, late, overdue, overdueAmount, next }.
 * A level can hold more than one academic year (a repeated year); its totals
 * add them up and its installments run year after year.
 */
export function toTuitionLevels(response, now = new Date()) {
  return asArray(response?.data).map((raw) => {
    const label = levelLabel(raw?.level_name);
    const fees = asArray(raw?.tuition_fees);
    const yearOf = Object.fromEntries(fees.map((f) => [f?.tuition_fee_id, String(f?.academic_year ?? "").trim() || null]));
    const total = fees.reduce((s, f) => s + num(f?.tuition_fee_total), 0);
    const paid = fees.reduce((s, f) => s + num(f?.amount_paid), 0);
    const left = fees.reduce((s, f) => s + Math.max(0, toNumber(f?.amount_left) ?? num(f?.tuition_fee_total) - num(f?.amount_paid)), 0);
    const installments = asArray(raw?.installment_slots).map((s) => toInstallment(s, yearOf[s?.tuition_fee_id] ?? null, now));
    const overdueList = installments.filter((i) => i.state === "overdue");

    return {
      id: String(raw?.level_id ?? label.short),
      short: label.short,
      name: label.name,
      academicYears: fees.map((f) => yearOf[f?.tuition_fee_id]).filter(Boolean),
      total,
      paid,
      left,
      percent: total > 0 ? Math.min(100, (paid / total) * 100) : 100,
      installments,
      completed: installments.filter((i) => i.completed).length,
      onTime: installments.filter((i) => i.state === "onTime").length,
      late: installments.filter((i) => i.state === "late").length,
      overdue: overdueList.length,
      overdueAmount: overdueList.reduce((s, i) => s + i.left, 0),
      next: installments.find((i) => !i.completed && i.state !== "overdue") ?? null,
    };
  });
}

/** The level to open on: the latest one with something left to pay, else the latest. */
export function defaultLevelId(levels) {
  const owing = [...levels].reverse().find((l) => l.left > 0);
  return (owing ?? levels[levels.length - 1])?.id ?? null;
}

export const formatDay = (d, withYear = true) =>
  d ? d.toLocaleDateString(dateLocale(), { day: "numeric", month: "short", ...(withYear ? { year: "numeric" } : {}) }) : null;

/** "Due today", "Due in 5 days", "3 days overdue", "Due 12 Jan 2027". */
export function dueText(installment) {
  const { daysLeft, dueDate } = installment;
  if (daysLeft === null) return t("No due date");
  if (daysLeft < 0) return tn(-daysLeft, "{0} day overdue", "{0} days overdue");
  if (daysLeft === 0) return t("Due today");
  if (daysLeft === 1) return t("Due tomorrow");
  if (daysLeft <= SOON_DAYS) return t("Due in {0} days", [daysLeft]);
  return t("Due {0}", [formatDay(dueDate)]);
}

/** Short status for an installment's chip. */
export function stateLabel(installment) {
  switch (installment.state) {
    case "onTime":
      return t("Paid on time");
    case "late":
      return t("Paid late");
    case "overdue":
      return t("Overdue");
    case "partial":
      return t("{0}% paid", [Math.round(installment.percent)]);
    case "soon":
      return installment.daysLeft === 0 ? t("Due today") : t("Due soon");
    default:
      return t("Upcoming");
  }
}
