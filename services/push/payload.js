// Turns every kind of incoming notification (an FCM RemoteMessage today, a
// Laravel broadcast over Ably later) into one shape, works out the key used
// to spot the same notification arriving twice, and the screen a tap opens.
//
// Pure functions only: no React Native imports, so they run anywhere.

/**
 * @typedef {Object} AppNotification
 * @property {string} key      Identity used to drop duplicates (see notificationKey).
 * @property {string|null} id  The Laravel notification id when the sender gave one.
 * @property {string} title
 * @property {string} body
 * @property {string|null} type  The notification's type (e.g. "exam_results_available").
 * @property {Record<string, string>} data  The sender's data, values as strings.
 * @property {string} route    Where a tap leads (an Expo Router path).
 * @property {"fcm"|"realtime"|"local"} source
 * @property {boolean} displayable  Has text to show. A message without any (or with
 *   data.silent = "true") only refreshes data.
 */

const str = (v) => (v === null || v === undefined ? "" : String(v)).trim();

const isDisplayable = (data, ...texts) => texts.some(Boolean) && str(data.silent).toLowerCase() !== "true";

// Laravel puts the database notification's UUID on broadcasts as `id`; the
// FCM sender is expected to send the same value as `notification_id` (see
// docs/PUSH_NOTIFICATIONS.md). Either way the two copies share one key.
const ID_FIELDS = ["notification_id", "notificationId", "id"];

/** FCM data values are always strings; nested JSON is sent as a string too. */
const flattenData = (data) => {
  const out = {};
  if (!data || typeof data !== "object") return out;
  for (const [k, v] of Object.entries(data)) {
    if (v === null || v === undefined) continue;
    out[k] = typeof v === "object" ? JSON.stringify(v) : String(v);
  }
  return out;
};

// Content keys (no id from the sender) only stand for "the same text just
// now", so they are kept briefly; see dedupe.js.
export const CONTENT_KEY_PREFIX = "c:";

/**
 * The identity of a notification: the Laravel id if there is one, else the
 * FCM message id, else its text.
 */
export function notificationKey({ id, messageId, title, body }) {
  if (id) return `n:${id}`;
  if (messageId) return `m:${messageId}`;
  return `${CONTENT_KEY_PREFIX}${str(title).toLowerCase()}|${str(body).toLowerCase()}`;
}

// ---------------------------------------------------------------------------
// Where a tap leads

// Screens a notification may open. An explicit `route` from the sender is
// only followed when it starts with one of these, so a payload can never send
// the student somewhere unexpected.
const ALLOWED_ROUTE_PREFIXES = [
  "/Home",
  "/Schedule",
  "/Exam",
  "/Resit",
  "/Course",
  "/exam/",
  "/election/",
  "/event/",
  "/setting",
  "/notification/",
  "/profile/",
];

export const DEFAULT_ROUTE = "/notification/Notification";

const safeId = (v) => {
  const s = str(v);
  return /^[A-Za-z0-9_-]{1,64}$/.test(s) ? s : null;
};

/** A sender-provided route, if it is one of the app's screens. */
export function sanitizeRoute(value) {
  let s = str(value);
  if (!s) return null;
  // Accept deep links in the app's scheme as well: sssstudent://exam/...
  s = s.replace(/^sssstudent:\/\//i, "/");
  if (!s.startsWith("/") || s.startsWith("//") || /[\s\\]|\.\./.test(s)) return null;
  const allowed = ALLOWED_ROUTE_PREFIXES.some((p) =>
    p.endsWith("/") ? s.startsWith(p) && s.length > p.length : s === p || s.startsWith(`${p}/`) || s.startsWith(`${p}?`),
  );
  return allowed ? s : null;
}

// Matched in order against the notification's type (and Laravel class name),
// the same vocabulary the notifications screen groups by.
const ROUTE_RULES = [
  { match: /resit/i, route: () => "/Resit" },
  {
    match: /result|score|grade|gpa/i,
    route: ({ examId }) => (examId ? `/exam/exam-result/${examId}` : "/Exam"),
  },
  {
    match: /standing|rank/i,
    route: ({ examId }) => (examId ? `/exam/exam-standings/${examId}` : "/Exam"),
  },
  {
    match: /exam.?timetable|timetable.?exam/i,
    route: ({ examId }) => (examId ? `/exam/exam-timetable/${examId}` : "/Exam"),
  },
  { match: /exam/i, route: () => "/Exam" },
  { match: /additional.?fee/i, route: () => "/setting/finances/AdditionalFee" },
  { match: /registration.?fee/i, route: () => "/setting/finances/RegistrationFee" },
  { match: /payment|paid|transaction|receipt/i, route: () => "/setting/finances/Transaction" },
  { match: /fee|tuition|installment/i, route: () => "/setting/finances/TuitionFeeStructure" },
  // An event invitation opens the event. Checked before the timetable rule so
  // "scheduled_event" is not a timetable.
  { match: /event/i, route: ({ eventId }) => (eventId ? `/event/${eventId}` : DEFAULT_ROUTE) },
  // Announcements are read in the notifications list; checked before the
  // timetable rule so "scheduled_announcement" is not a timetable.
  { match: /announcement/i, route: () => DEFAULT_ROUTE },
  // After the fee rules: "fee_schedule_available" is about fees.
  { match: /timetable|schedule|semester/i, route: () => "/Schedule" },
  { match: /winner|concluded|election.?result/i, route: () => "/setting/election/ElectionResult" },
  { match: /vot/i, route: () => "/election/ElectionVoting" },
  { match: /candidac|application/i, route: () => "/setting/election/Application" },
  { match: /election/i, route: () => "/election/ElectionRole" },
  { match: /course/i, route: () => "/Course" },
];

/**
 * The screen a notification opens: the sender's `route` when it is allowed,
 * else one picked from its type, else the notifications list.
 */
export function routeForNotification(data = {}) {
  const explicit = sanitizeRoute(data.route ?? data.deep_link ?? data.link);
  if (explicit) return explicit;
  const hint = `${str(data.type)} ${str(data.notification_type)} ${str(data.category)} ${str(data.laravel_type)}`;
  const examId = safeId(data.exam_id ?? data.examId);
  const eventId = safeId(data.event_id ?? data.eventId);
  const rule = ROUTE_RULES.find((r) => r.match.test(hint));
  return rule ? rule.route({ examId, eventId }) : DEFAULT_ROUTE;
}

// ---------------------------------------------------------------------------
// Normalising each source

/**
 * An FCM RemoteMessage ({ messageId, data, notification }) -> AppNotification.
 * Works for notification messages, data-only messages, and the RemoteMessage
 * handed back when a notification is tapped.
 */
export function fromRemoteMessage(message, source = "fcm") {
  const data = flattenData(message?.data);
  const notification = message?.notification ?? {};
  const id = ID_FIELDS.map((f) => str(data[f])).find(Boolean) || null;
  const title = str(notification.title) || str(data.title) || "SSS Student";
  const body = str(notification.body) || str(data.body) || str(data.message);
  const type = str(data.type) || null;
  return {
    key: notificationKey({ id, messageId: str(message?.messageId), title, body }),
    id,
    title,
    body,
    type,
    data,
    route: routeForNotification(data),
    source,
    displayable: isDisplayable(data, str(notification.title), str(notification.body), str(data.title), str(data.body), str(data.message)),
  };
}

/**
 * A Laravel broadcast notification (what Ably delivers on the student's
 * private channel App.Models.Student.{id}): the notification's toBroadcast()
 * array plus `id` (the database notification id) and `type` (the PHP class).
 */
export function fromRealtimePayload(payload) {
  const raw = payload && typeof payload === "object" ? payload : {};
  const data = flattenData(raw.data && typeof raw.data === "object" ? { ...raw, ...raw.data } : raw);
  delete data.data;
  // Laravel overwrites `type` with the class name on broadcasts; keep it for
  // routing as `laravel_type`, and prefer an explicit notification_type.
  const laravelType = str(raw.type);
  if (laravelType.includes("\\")) {
    data.laravel_type = laravelType;
    data.type = str(raw.notification_type) || laravelType.split("\\").pop();
  }
  const id = ID_FIELDS.map((f) => str(data[f])).find(Boolean) || null;
  const title = str(data.title) || "SSS Student";
  const body = str(data.body) || str(data.message);
  return {
    key: notificationKey({ id, title, body }),
    id,
    title,
    body,
    type: str(data.type) || null,
    data,
    route: routeForNotification(data),
    source: "realtime",
    displayable: isDisplayable(data, str(data.title), body),
  };
}

// Marks the copy this app shows itself, so the foreground handler can tell it
// from a remote notification and a tap can be traced back to its key.
export const LOCAL_MARKER = "__sss_key";

/** The data attached to a notification the app shows itself. */
export function toLocalData(n) {
  return { ...n.data, [LOCAL_MARKER]: n.key, route: n.route };
}

/** A tapped notification's data (local or remote) -> AppNotification. */
export function fromTappedData(data, fallback = {}) {
  const flat = flattenData(data);
  const n = fromRemoteMessage({ data: flat, notification: fallback, messageId: fallback.messageId }, "local");
  return flat[LOCAL_MARKER] ? { ...n, key: flat[LOCAL_MARKER] } : n;
}
