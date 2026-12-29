import { t } from "../i18n/t";
// What the Notifications settings screen shows for GET/PUT
// student/notification-preferences. Only push can be switched off: the
// in-app list and live updates always get every notification.

/** Categories students get, in the order shown; anything else is shown after them. */
export const CATEGORY_INFO = {
  announcements: { get label() {
    return t("Announcements");
  }, get hint() {
    return t("News and notices from your school");
  } },
  exams: { get label() {
    return t("Exams and results");
  }, get hint() {
    return t("Exam timetables, results and resits");
  } },
  timetable: { get label() {
    return t("Class timetable");
  }, get hint() {
    return t("When your timetable is published or changes");
  } },
  fees: { get label() {
    return t("Fees and payments");
  }, get hint() {
    return t("Charges, payments received and reminders");
  } },
  events: { get label() {
    return t("School events");
  }, get hint() {
    return t("Events you're invited to");
  } },
  academic: { get label() {
    return t("Academic updates");
  }, get hint() {
    return t("New semesters, promotion and graduation");
  } },
  elections: { get label() {
    return t("Elections");
  }, get hint() {
    return t("Applications, voting and results");
  } },
  account: { get label() {
    return t("Account");
  }, get hint() {
    return t("Changes to your account");
  } },
};

/** Categories that never reach a student (teacher-only). */
const HIDDEN = new Set(["teaching"]);

const titleCase = (key) => {
  const s = String(key).replace(/[_-]+/g, " ").trim();
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : t("Other");
};

/** API body -> { pushEnabled, categories: [{ key, label, hint, enabled }] } (null while there is no data). */
export function toPreferences(body) {
  const data = body?.data ?? body;
  if (!data || typeof data !== "object" || !Array.isArray(data.categories)) return null;
  const order = Object.keys(CATEGORY_INFO);
  const categories = data.categories
    .filter((c) => c && typeof c.category === "string" && !HIDDEN.has(c.category))
    .map((c) => ({
      key: c.category,
      label: CATEGORY_INFO[c.category]?.label ?? titleCase(c.category),
      hint: CATEGORY_INFO[c.category]?.hint ?? null,
      enabled: c.enabled !== false,
    }))
    .sort((a, b) => {
      const ia = order.indexOf(a.key);
      const ib = order.indexOf(b.key);
      return (ia === -1 ? order.length : ia) - (ib === -1 ? order.length : ib);
    });
  return { pushEnabled: data.push_enabled !== false, categories };
}

/** The cached API body with `changes` ({ push_enabled?, categories? }) applied, for an optimistic update. */
export function applyPreferenceChanges(body, changes) {
  const data = body?.data;
  if (!data || !Array.isArray(data.categories)) return body;
  return {
    ...body,
    data: {
      ...data,
      ...("push_enabled" in changes ? { push_enabled: changes.push_enabled } : null),
      categories: data.categories.map((c) =>
        changes.categories && c.category in changes.categories ? { ...c, enabled: changes.categories[c.category] } : c,
      ),
    },
  };
}

/** The phone's permission -> what the screen says about it. */
export function devicePermissionInfo(permission, problem = null) {
  switch (permission) {
    case "granted":
    case "provisional":
      // Allowed, but the phone has no way to get them (yet).
      if (problem === "no-token") {
        return { state: "problem", title: t("Can't connect for alerts"), text: t("This phone couldn't get a push address. Check your internet connection and that Google Play services is up to date, then try again.") };
      }
      if (problem === "not-registered") {
        return { state: "problem", title: t("Not connected for alerts"), text: t("The school's server hasn't received this phone yet, so alerts can't reach it. Check your internet connection and try again.") };
      }
      return { state: "on", title: t("Allowed on this phone"), text: t("Alerts you turn on below will show on this phone.") };
    case "denied":
      return {
        state: "blocked",
        title: t("Blocked on this phone"),
        text: t("Your phone is blocking alerts from Smart School Suite. Allow notifications in your phone's settings to get them."),
      };
    case "undetermined":
      return { state: "ask", title: t("Not allowed yet"), text: t("Allow notifications so alerts can show on this phone.") };
    case "unavailable":
      return { state: "unavailable", title: t("Not available here"), text: t("Phone alerts work in the mobile app. You'll still see every notification in the app.") };
    default:
      return { state: "unknown", title: t("Checking this phone…"), text: null };
  }
}
