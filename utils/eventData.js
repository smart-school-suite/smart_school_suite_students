// Turns the student's school events (GET school-event/student/event-upcoming,
// see mocks/home.js) into what the Home event cards show. Tolerates missing
// or partial data.
import { assetUrl } from "./assets";
import { richTextToPlain } from "./richText";
import { dateLocale, t as tr, tn } from "../i18n/t";

const toDate = (value) => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

/** "24 Jan 2026" */
export const eventDay = (date) =>
  date ? date.toLocaleDateString(dateLocale(), { day: "numeric", month: "short", year: "numeric" }) : "";

/** One API event -> { id, title, image, start, end, startLabel, endLabel, likes, liked, ... } or null. */
export function toEventCard(raw, now = new Date()) {
  if (!raw?.event_id) return null;
  const start = toDate(raw.start_date);
  const end = toDate(raw.end_date);
  const images = (Array.isArray(raw.images) ? raw.images : []).map((img) => assetUrl(img?.object_key)).filter(Boolean);
  return {
    id: raw.event_id,
    title: raw.title || tr("School event"),
    description: raw.description ?? "",
    location: raw.location ?? null,
    organizer: raw.organizer ?? null,
    category: raw.category ?? null,
    image: images[0] ?? null,
    images,
    start,
    end,
    startLabel: eventDay(start),
    // A one-day event shows its date once.
    endLabel: end && (!start || eventDay(end) !== eventDay(start)) ? eventDay(end) : "",
    ongoing: Boolean(start && end && start <= now && now <= end),
    likes: Math.max(0, Number(raw.likes_count ?? 0) || 0),
    liked: Boolean(raw.is_liked),
  };
}

/** Events that have not ended, soonest first. */
export function toEventCards(rows, now = new Date()) {
  return (Array.isArray(rows) ? rows : [])
    .map((r) => toEventCard(r, now))
    .filter((e) => e && (!e.end || e.end >= now))
    .sort((a, b) => (a.start ?? 0) - (b.start ?? 0));
}

const sameDay = (a, b) => a && b && a.toDateString() === b.toDateString();
const weekdayDate = (d) =>
  d.toLocaleDateString(dateLocale(), { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const shortDate = (d) => d.toLocaleDateString(dateLocale(), { day: "numeric", month: "short" });
const clock = (d) => d.toLocaleTimeString(dateLocale(), { hour: "2-digit", minute: "2-digit" });

/** "in 3 days", "in 5 hours", "in 20 minutes" (ms > 0). */
const inTime = (ms) => {
  const minutes = Math.max(1, Math.round(ms / 60000));
  if (minutes < 60) return tn(minutes, "in {0} minute", "in {0} minutes");
  const hours = Math.round(minutes / 60);
  if (hours < 24) return tn(hours, "in {0} hour", "in {0} hours");
  const days = Math.round(hours / 24);
  return tn(days, "in {0} day", "in {0} days");
};

/** The two lines that say when an event is: the day(s), then the time(s). */
export function eventWhen(start, end) {
  if (!start) return { day: tr("Date to be announced"), time: "" };
  if (!end || sameDay(start, end)) {
    return { day: weekdayDate(start), time: end && end > start ? `${clock(start)} – ${clock(end)}` : clock(start) };
  }
  return {
    day: `${shortDate(start)} – ${end.toLocaleDateString(dateLocale(), { day: "numeric", month: "short", year: "numeric" })}`,
    time: tr("From {0} on {1} to {2} on {3}", [clock(start), shortDate(start), clock(end), shortDate(end)]),
  };
}

/**
 * One API event (GET school-event/student/events/{id}) -> what the event
 * page shows: everything on a card, plus its tags, when it is in words, and
 * whether it is coming up, on now, or over.
 */
export function toEventDetail(raw, now = new Date()) {
  const card = toEventCard(raw, now);
  if (!card) return null;
  const tags = (Array.isArray(raw.tags) ? raw.tags : [])
    .map((t) => (typeof t === "string" ? t : t?.name))
    .filter((t) => typeof t === "string" && t.trim())
    .map((t) => t.trim());
  const status = card.ongoing ? "ongoing" : card.end && card.end < now ? "ended" : "upcoming";
  const statusLabel =
    status === "ongoing"
      ? tr("Happening now")
      : status === "ended"
        ? tr("Ended {0}", [eventDay(card.end)])
        : card.start
          ? tr("Starts {0}", [inTime(card.start - now)])
          : tr("Coming up");
  return {
    ...card,
    // The API's placeholder, or an empty editor value ("<p></p>"), means none.
    description: ["", "No description available"].includes(richTextToPlain(card.description)) ? "" : card.description,
    tags,
    status,
    statusLabel,
    when: eventWhen(card.start, card.end),
  };
}
