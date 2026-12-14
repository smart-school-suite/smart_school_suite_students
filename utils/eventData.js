// Turns the student's school events (GET school-event/student/event-upcoming,
// see mocks/home.js) into what the Home event cards show. Tolerates missing
// or partial data.
import { assetUrl } from "./assets";

const toDate = (value) => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

/** "24 Jan 2026" */
export const eventDay = (date) =>
  date ? date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";

/** One API event -> { id, title, image, start, end, startLabel, endLabel, likes, liked, ... } or null. */
export function toEventCard(raw, now = new Date()) {
  if (!raw?.event_id) return null;
  const start = toDate(raw.start_date);
  const end = toDate(raw.end_date);
  const images = (Array.isArray(raw.images) ? raw.images : []).map((img) => assetUrl(img?.object_key)).filter(Boolean);
  return {
    id: raw.event_id,
    title: raw.title || "School event",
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
