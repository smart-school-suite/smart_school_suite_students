// Turns the additional-fee responses (see mocks/additionalFees.js) into what
// the Additional Fees screen shows.

import { asArray } from "./safe";
import { toNumber } from "./student";
import { richTextOrEmpty } from "./richText";
import { dateLocale, t, tn } from "../i18n/t";

const DAY = 24 * 60 * 60 * 1000;
const SOON_DAYS = 7;

// "2026-12-20" is a local calendar date (new Date() would read it as UTC).
const parseDay = (value) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value ?? ""));
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
};
const parseStamp = (value) => {
  const d = value ? new Date(value) : null;
  return d && !isNaN(d.getTime()) ? d : null;
};
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/**
 * One fee row -> { id, title, reason, description, amount, dueDate, billedAt,
 * updatedAt, paid, state, daysLeft }. `state` is what the student needs to
 * know: "paid", "overdue" (status "due" or past its date), "soon" (due within
 * a week), "open" (due later) or "noDate".
 */
export const toFee = (raw, now = new Date()) => {
  const dueDate = parseDay(raw?.due_date);
  const paid = raw?.status === "paid";
  const daysLeft = dueDate ? Math.round((dueDate - startOfDay(now)) / DAY) : null;
  let state = "open";
  if (paid) state = "paid";
  else if (raw?.status === "due" || (daysLeft !== null && daysLeft < 0)) state = "overdue";
  else if (daysLeft === null) state = "noDate";
  else if (daysLeft <= SOON_DAYS) state = "soon";

  return {
    id: String(raw?.id ?? ""),
    title: raw?.fee_category?.title?.trim() || t("Additional fee"),
    reason: String(raw?.reason ?? "").trim(),
    description: richTextOrEmpty(String(raw?.fee_category?.description ?? "").trim()),
    amount: toNumber(raw?.amount) ?? 0,
    dueDate,
    billedAt: parseStamp(raw?.created_at),
    updatedAt: parseStamp(raw?.updated_at),
    paid,
    state,
    daysLeft,
  };
};

const ORDER = { overdue: 0, soon: 1, open: 2, noDate: 3, paid: 4 };

/** The three status responses -> { toPay, paid }, each sorted for the student. */
export const toFeeLists = (responses, now = new Date()) => {
  const all = [...asArray(responses?.unpaid), ...asArray(responses?.due), ...asArray(responses?.paid)].map((r) =>
    toFee(r, now),
  );
  const toPay = all
    .filter((f) => !f.paid)
    .sort((a, b) => ORDER[a.state] - ORDER[b.state] || (a.dueDate?.getTime() ?? Infinity) - (b.dueDate?.getTime() ?? Infinity));
  const paid = all.filter((f) => f.paid).sort((a, b) => (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0));
  return { toPay, paid };
};

/** Totals for the summary card. */
export const feeTotals = ({ toPay, paid }) => {
  const outstanding = toPay.reduce((s, f) => s + f.amount, 0);
  const settled = paid.reduce((s, f) => s + f.amount, 0);
  return {
    outstanding,
    settled,
    billed: outstanding + settled,
    overdue: toPay.filter((f) => f.state === "overdue").length,
    overdueAmount: toPay.filter((f) => f.state === "overdue").reduce((s, f) => s + f.amount, 0),
    next: toPay.find((f) => f.dueDate && f.state !== "overdue") ?? null,
  };
};

export const formatDay = (d, withYear = false) =>
  d ? d.toLocaleDateString(dateLocale(), { day: "numeric", month: "short", ...(withYear ? { year: "numeric" } : {}) }) : "";

/** "Overdue by 5 days", "Due today", "Due tomorrow", "Due in 3 days", "Due 20 Dec", "No due date", "Paid". */
export const dueLabel = (fee) => {
  if (fee.paid) return t("Paid");
  if (fee.daysLeft === null) return t("No due date");
  if (fee.daysLeft < 0) return tn(-fee.daysLeft, "Overdue by {0} day", "Overdue by {0} days");
  if (fee.state === "overdue") return t("Overdue");
  if (fee.daysLeft === 0) return t("Due today");
  if (fee.daysLeft === 1) return t("Due tomorrow");
  if (fee.daysLeft <= SOON_DAYS) return t("Due in {0} days", [fee.daysLeft]);
  return `Due ${formatDay(fee.dueDate)}`;
};

const SECTION_TITLES = { get overdue() {
    return t("Overdue");
  }, get soon() {
    return t("Due this week");
  }, get open() {
    return t("Due later");
  }, get noDate() {
    return t("No due date");
  } };

/**
 * The list under a tab, in titled groups with their totals. Fees to pay are
 * grouped by urgency (already in that order); paid fees by the month they
 * were paid, newest first.
 */
export const feeSections = (fees, tab, now = new Date()) => {
  const groups = [];
  for (const fee of fees) {
    let key;
    let title;
    if (tab === "paid") {
      const d = fee.updatedAt;
      key = d ? `${d.getFullYear()}-${d.getMonth()}` : "undated";
      title = d
        ? d.toLocaleDateString(
            dateLocale(),
            d.getFullYear() === now.getFullYear() ? { month: "long" } : { month: "long", year: "numeric" },
          )
        : t("Date not recorded");
    } else {
      key = fee.state;
      title = SECTION_TITLES[fee.state] ?? t("To pay");
    }
    let group = groups[groups.length - 1];
    if (!group || group.key !== key) {
      group = { key, title, total: 0, items: [] };
      groups.push(group);
    }
    group.items.push(fee);
    group.total += fee.amount;
  }
  return groups;
};
