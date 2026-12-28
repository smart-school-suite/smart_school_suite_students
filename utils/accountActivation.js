import { dateLocale, t, tn } from "../i18n/t";
// The student's account activation (what the school calls the student's
// subscription). The API refuses a student without an active one with
// 403 and the error code below, on sign-in and on every student route; the
// app then signs them out and shows the "account not activated" page.
// Plain ES module with no imports, so the tests can run it in Node.

export const INACTIVE_CODE = "SUBSCRIPTION_INACTIVE";

/** True for the API's "account not activated" refusal. */
export const isInactiveError = (error) => {
  const response = error?.response;
  if (response?.status !== 403) return false;
  const data = response.data ?? {};
  return data?.meta?.error_code === INACTIVE_CODE || data?.message === INACTIVE_CODE;
};

/** What the fallback page shows, from the refusal (falls back to a generic text). */
export const inactiveInfo = (error) => {
  const data = error?.response?.data ?? {};
  const status = data?.data?.subscription?.status ?? null;
  const expired = status === "expired" || /expired/i.test(data?.errors?.description ?? "");
  return {
    status: expired ? "expired" : "not_activated",
    title: expired ? t("Your account activation has expired") : t("Your account is not activated"),
    description:
      data?.errors?.description ||
      (expired
        ? t("Your student account activation has expired. Please contact your school administration to activate your account again.")
        : t("Your student account has not been activated yet. Please contact your school administration to activate your account.")),
    expiresAt: data?.data?.subscription?.expires_at ?? null,
  };
};

const day = (iso) => {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString(dateLocale(), { day: "numeric", month: "short", year: "numeric" });
};

/**
 * The settings card for GET auth/student/subscription:
 * { tone: "ok" | "warn" | "danger", badge, headline, rows: [{ label, value }] }.
 * Ending within 30 days is shown as a warning.
 */
export const activationView = (summary) => {
  if (!summary) return null;
  const daysLeft = Number(summary.days_left ?? 0);
  const rows = [];
  if (summary.academic_year) rows.push({ label: t("Academic year"), value: summary.academic_year });
  if (day(summary.activated_at)) rows.push({ label: t("Activated on"), value: day(summary.activated_at) });
  if (day(summary.expires_at)) {
    rows.push({ label: summary.active ? t("Valid until") : t("Expired on"), value: day(summary.expires_at) });
  }

  if (summary.active) {
    const soon = daysLeft <= 30;
    return {
      tone: soon ? "warn" : "ok",
      badge: soon ? t("Ending soon") : t("Active"),
      headline:
        daysLeft === 0 ? t("Ends today") : tn(daysLeft, "{0} day left", "{0} days left"),
      rows,
    };
  }
  return {
    tone: "danger",
    badge: summary.status === "expired" ? t("Expired") : t("Not activated"),
    headline: t("Contact your school administration to activate your account."),
    rows,
  };
};
