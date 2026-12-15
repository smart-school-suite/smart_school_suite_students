// What the Notifications settings screen shows for GET/PUT
// student/notification-preferences. Only push can be switched off: the
// in-app list and live updates always get every notification.

/** Categories students get, in the order shown; anything else is shown after them. */
export const CATEGORY_INFO = {
  announcements: { label: "Announcements", hint: "News and notices from your school" },
  exams: { label: "Exams and results", hint: "Exam timetables, results and resits" },
  timetable: { label: "Class timetable", hint: "When your timetable is published or changes" },
  fees: { label: "Fees and payments", hint: "Charges, payments received and reminders" },
  events: { label: "School events", hint: "Events you're invited to" },
  academic: { label: "Academic updates", hint: "New semesters, promotion and graduation" },
  elections: { label: "Elections", hint: "Applications, voting and results" },
  account: { label: "Account", hint: "Changes to your account" },
};

/** Categories that never reach a student (teacher-only). */
const HIDDEN = new Set(["teaching"]);

const titleCase = (key) => {
  const s = String(key).replace(/[_-]+/g, " ").trim();
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : "Other";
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
export function devicePermissionInfo(permission) {
  switch (permission) {
    case "granted":
    case "provisional":
      return { state: "on", title: "Allowed on this phone", text: "Alerts you turn on below will show on this phone." };
    case "denied":
      return {
        state: "blocked",
        title: "Blocked on this phone",
        text: "Your phone is blocking alerts from Smart School Suite. Allow notifications in your phone's settings to get them.",
      };
    case "undetermined":
      return { state: "ask", title: "Not allowed yet", text: "Allow notifications so alerts can show on this phone." };
    case "unavailable":
      return { state: "unavailable", title: "Not available here", text: "Phone alerts work in the mobile app. You'll still see every notification in the app." };
    default:
      return { state: "unknown", title: "Checking this phone…", text: null };
  }
}
