// Turns GET fee-payment/student/transactions into what the Transactions
// screen shows. Each row is { id, payer_name, transaction_id, payment_date,
// payment_title, payment_method, amount }; the server sends them newest first
// but they are sorted again here so the screen never depends on it.

import { toNumber } from "./student";
import { dateLocale, t as tr } from "../i18n/t";

/** What the payment was for, from its title. */
export const KINDS = {
  tuition: { get label() {
    return tr("Tuition");
  } },
  registration: { get label() {
    return tr("Registration");
  } },
  additional: { get label() {
    return tr("Additional");
  } },
};

export function kindOf(title) {
  const t = String(title ?? "").toLowerCase();
  if (t === "tuition fee") return "tuition";
  if (t === "registration fee") return "registration";
  return "additional";
}

const METHODS = {
  get cash() {
    return tr("Cash");
  },
  get cheque() {
    return tr("Cheque");
  },
  get credit_card() {
    return tr("Credit card");
  },
  get debit_card() {
    return tr("Debit card");
  },
  get bank_transfer() {
    return tr("Bank transfer");
  },
};

/** "bank_transfer" -> "Bank transfer"; unknown values are tidied, not hidden. */
export function methodLabel(method) {
  const key = String(method ?? "").trim().toLowerCase();
  if (!key || key === "unknown") return null;
  if (METHODS[key]) return METHODS[key];
  const words = key.replace(/[_-]+/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const validDate = (value) => {
  const d = value ? new Date(value) : null;
  return d && !Number.isNaN(d.getTime()) ? d : null;
};

export function toTransaction(raw) {
  const reference = String(raw?.transaction_id ?? "").trim();
  return {
    id: String(raw?.id ?? reference),
    title: String(raw?.payment_title ?? "").trim() || tr("Payment"),
    kind: kindOf(raw?.payment_title),
    amount: toNumber(raw?.amount) ?? 0,
    method: methodLabel(raw?.payment_method),
    reference: reference && reference !== "N/A" ? reference : null,
    payer: String(raw?.payer_name ?? "").trim() || null,
    date: validDate(raw?.payment_date),
  };
}

export function toTransactions(response) {
  const rows = Array.isArray(response?.data) ? response.data : [];
  return rows
    .map(toTransaction)
    .sort((a, b) => (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0));
}

/** Total paid, how many payments, and the total for each kind. */
export function transactionTotals(list) {
  const byKind = { tuition: 0, registration: 0, additional: 0 };
  let total = 0;
  for (const t of list) {
    total += t.amount;
    byKind[t.kind] += t.amount;
  }
  return { total, count: list.length, byKind, last: list[0]?.date ?? null };
}

/** [{ key, title: "December 2026", total, items }], newest month first. */
export function groupByMonth(list, now = new Date()) {
  const groups = [];
  for (const t of list) {
    const key = t.date ? `${t.date.getFullYear()}-${t.date.getMonth()}` : "undated";
    let group = groups[groups.length - 1];
    if (!group || group.key !== key) {
      const sameYear = t.date && t.date.getFullYear() === now.getFullYear();
      const title = t.date
        ? t.date.toLocaleDateString(dateLocale(), sameYear ? { month: "long" } : { month: "long", year: "numeric" })
        : tr("Date not recorded");
      group = { key, title, total: 0, items: [] };
      groups.push(group);
    }
    group.items.push(t);
    group.total += t.amount;
  }
  return groups;
}

/** "12 Dec · 10:24" on the list. */
export function shortWhen(date) {
  if (!date) return null;
  const day = date.toLocaleDateString(dateLocale(), { day: "numeric", month: "short" });
  const time = date.toLocaleTimeString(dateLocale(), { hour: "2-digit", minute: "2-digit" });
  return `${day} · ${time}`;
}

/** "Fri 12 December 2026 at 10:24" on the receipt. */
export function longWhen(date) {
  if (!date) return null;
  const day = date.toLocaleDateString(dateLocale(), { weekday: "short", day: "numeric", month: "long", year: "numeric" });
  const time = date.toLocaleTimeString(dateLocale(), { hour: "2-digit", minute: "2-digit" });
  return `${day} at ${time}`;
}

/** "3 days ago", "today", for the summary's last payment. */
export function relativeDay(date, now = new Date()) {
  if (!date) return null;
  const start = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((start(now) - start(date)) / 86400000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return tr("{0} days ago", [days]);
  return date.toLocaleDateString(dateLocale(), { day: "numeric", month: "short" });
}
