// Helpers for the notifications screen. The API returns Laravel database
// notifications: { id, type: "App\\Notifications\\ExamResultsAvailable",
// data: { type?, title, body | message, ... }, read_at, created_at }.

import { asArray } from "./safe";
import { t as tr } from "../i18n/t";

// Category -> what a notification is about. Keys are matched against the
// notification's data.type first, then its class name.
const CATEGORY_RULES = [
  { key: "result", match: /result|score|grade|gpa/i },
  { key: "exam", match: /exam|resit/i },
  { key: "fee", match: /fee|payment|paid|tuition|transaction/i },
  { key: "timetable", match: /timetable|schedule|semester|availability/i },
  { key: "event", match: /event/i },
  { key: "election", match: /election|candidacy|vote|voting/i },
  { key: "announcement", match: /announcement/i },
];

export const CATEGORY_LABELS = {
  get result() {
    return tr("Results");
  },
  get exam() {
    return tr("Exams");
  },
  get fee() {
    return tr("Fees");
  },
  get timetable() {
    return tr("Timetable");
  },
  get event() {
    return tr("Event");
  },
  get election() {
    return tr("Election");
  },
  get announcement() {
    return tr("Announcement");
  },
  get general() {
    return tr("General");
  },
};

const categoryOf = (raw) => {
  const hint = `${raw?.data?.type ?? ""} ${raw?.type ?? ""}`;
  return CATEGORY_RULES.find((r) => r.match.test(hint))?.key ?? "general";
};

// Some titles start with an emoji ("🎓 Mid Term Results Available"); the
// category icon already says it, so it is dropped from the title.
const stripLeadingEmoji = (text) => text.replace(/^[\p{Extended_Pictographic}️‍\s]+/u, "");

const toDate = (value) => {
  const d = value ? new Date(value) : null;
  return d && !isNaN(d.getTime()) ? d : null;
};

/** One API notification -> what the screen shows. */
export const toNotification = (raw) => {
  const data = raw?.data && typeof raw.data === "object" ? raw.data : {};
  const title = stripLeadingEmoji(String(data.title ?? "").trim()) || tr("Notification");
  const body = String(data.body ?? data.message ?? "").trim();
  return {
    id: String(raw?.id ?? `${title}-${raw?.created_at ?? ""}`),
    title,
    body,
    category: categoryOf(raw),
    createdAt: toDate(raw?.created_at),
    read: Boolean(raw?.read_at),
    // An event invitation opens the event.
    eventId: typeof data.event_id === "string" && data.event_id ? data.event_id : null,
    // What the screen needs to work out where a tap leads (see
    // routeForNotification in services/push/payload.js).
    data: { ...data, laravel_type: String(raw?.type ?? "") },
  };
};

// The words on a notification's link, by the screen it opens.
const ACTION_LABELS = [
  [/^\/notification\/Notification\?announcementId=/, "Read more"],
  [/^\/exam\/exam-result\//, "View results"],
  [/^\/exam\/exam-standings\//, "See the standings"],
  [/^\/exam\/(exam|resit)-timetable\//, "View timetable"],
  [/^\/event\//, "View event"],
  [/^\/setting\/finances\/Transaction\?reference=/, "View receipt"],
  [/^\/setting\/finances\/Transaction/, "View payments"],
  [/^\/setting\/finances\//, "View fees"],
  [/^\/Resit/, "View resits"],
  [/^\/Exam/, "View exams"],
  [/^\/Schedule/, "View timetable"],
  [/^\/Course/, "View courses"],
  [/^\/setting\/election\/ElectionResult/, "View results"],
  [/^\/election\/ElectionVoting/, "Vote now"],
  [/^\/election\/ElectionRole/, "See the positions"],
  [/^\/setting\/election\/Application/, "View my applications"],
  [/^\/setting$/, "View activation"],
];

/** "View receipt", "View results"…: the link text for a notification opening `route`. */
export const actionLabel = (route) => tr(ACTION_LABELS.find(([match]) => match.test(String(route ?? "")))?.[1] ?? "Open");

/**
 * The `data` of GET student/notifications ({ unread: [], read: [] }) as one
 * list, newest first.
 */
export const toNotificationList = (data) =>
  [...asArray(data?.unread), ...asArray(data?.read)]
    .map(toNotification)
    .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** Groups a newest-first list into Today / Yesterday / This week / Earlier. */
export const groupByDay = (items, now = new Date()) => {
  const today = startOfDay(now).getTime();
  const DAY = 86400000;
  const bucket = (d) => {
    if (!d) return tr("Earlier");
    const t = startOfDay(d).getTime();
    if (t >= today) return tr("Today");
    if (t >= today - DAY) return tr("Yesterday");
    if (t >= today - 6 * DAY) return tr("This week");
    return tr("Earlier");
  };
  const groups = [];
  for (const item of items) {
    const title = bucket(item.createdAt);
    const last = groups[groups.length - 1];
    if (last?.title === title) last.items.push(item);
    else groups.push({ title, items: [item] });
  }
  return groups;
};

/** "Your results for the **Mid Term** are out" -> [{ text, bold }]. */
export const parseBold = (text) =>
  String(text ?? "")
    .replace(/\s{2,}/g, " ")
    .split(/(\*\*[^*]+\*\*)/g)
    .filter(Boolean)
    .map((part) =>
      part.startsWith("**") && part.endsWith("**") ? { text: part.slice(2, -2), bold: true } : { text: part, bold: false },
    );
