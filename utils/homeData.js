// Turns backend responses (see mocks/home.js for their shapes) into what the
// Home screen shows. Every function tolerates missing or partial data.
import { fromDateKey, toDateKey } from "./schedule";

/** Laravel may hand JSON columns back still encoded as a string. */
const parseJson = (value, fallback) => {
  if (typeof value !== "string") return value ?? fallback;
  try {
    return JSON.parse(value) ?? fallback;
  } catch {
    return fallback;
  }
};

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

/**
 * Announcement content is written in a rich-text editor, so it comes as
 * HTML. The app shows plain text: paragraphs and line breaks stay, list items
 * get a bullet, every other tag goes.
 */
export function htmlToText(html) {
  if (typeof html !== "string" || !html) return "";
  return html
    .replace(/<\s*br\s*\/?>/gi, "\n")
    .replace(/<\s*li[^>]*>/gi, "• ")
    .replace(/<\s*\/\s*(p|div|li|h[1-6]|blockquote|ul|ol)\s*>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, code) => {
      if (code[0] === "#") {
        const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
        return Number.isFinite(n) ? String.fromCodePoint(n) : m;
      }
      return ENTITIES[code.toLowerCase()] ?? m;
    })
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Student announcements response -> flat list the cards and sheet use, newest first. */
export function toAnnouncements(rows) {
  return (Array.isArray(rows) ? rows : [])
    .map((row) => {
      const a = row?.announcement ?? row;
      if (!a?.id) return null;
      const label = a.announcement_label ?? null;
      const tags = parseJson(a.tags, []);
      return {
        id: a.id,
        title: a.title ?? "",
        content: htmlToText(a.content),
        published_at: a.published_at ?? a.created_at ?? null,
        expires_at: a.expires_at ?? null,
        label: label?.name ?? "info",
        labelColor: parseJson(label?.color, null),
        category: a.announcement_category?.name ?? null,
        tags: (Array.isArray(tags) ? tags : []).map((t) => (typeof t === "string" ? t : t?.name)).filter(Boolean),
        seen: Boolean(row?.seen_at),
      };
    })
    .filter(Boolean)
    .sort((a, b) => new Date(b.published_at) - new Date(a.published_at));
}

/**
 * Announcement labels response -> tab list, "all" first. Labels the student
 * has announcements under come next, in the labels' order; labels with none
 * are left out. Without a labels response (it failed or is still loading)
 * the tabs come from the announcements themselves.
 */
export function toAnnouncementTabs(labels, announcements = null) {
  const list = (Array.isArray(labels) ? labels : []).filter((l) => l?.name && l.status !== false);
  const used = Array.isArray(announcements) ? new Set(announcements.map((a) => a.label)) : null;
  const names = [...new Set([...list.map((l) => l.name), ...(used ?? [])])]
    .filter((n) => n !== "all" && (!used || used.has(n)));
  return ["all", ...names].map((name) => ({
    id: name,
    color: parseJson(list.find((l) => l.name === name)?.color, null),
  }));
}

/** Student exams response -> the next exam that has not ended yet (or null). */
export function pickUpcomingExam(response, now = new Date()) {
  const today = toDateKey(now);
  const exams = (Array.isArray(response) ? response : [])
    .flatMap((semester) => semester?.exams ?? [])
    .filter((e) => e?.exam_id && e.start_date && (e.end_date ?? e.start_date) >= today);
  exams.sort((a, b) => (fromDateKey(a.start_date) ?? 0) - (fromDateKey(b.start_date) ?? 0));
  return exams[0] ?? null;
}
