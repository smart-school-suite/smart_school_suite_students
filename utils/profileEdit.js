// The details a student can change about themselves (PATCH
// auth/student/profile). The API only accepts these fields; add to the
// list here when the API's UpdateStudentProfileService::EDITABLE grows.
// Kept free of imports so it can be tested in Node.

export const EDITABLE_FIELDS = [
  {
    key: "username",
    label: "Username",
    hint: "3 to 30 characters: letters, numbers, dots, underscores and emoji.",
    placeholder: "e.g. jane.doe 🌻",
  },
  {
    key: "phone",
    label: "Phone number",
    hint: "Include your country code, e.g. +237 6 77 12 34 56.",
    placeholder: "+237 6 77 12 34 56",
  },
];

/** The same clean-up the API does before checking (emoji are left alone). */
export const normalizeUsername = (v) => String(v ?? "").trim().toLowerCase();
export const normalizePhone = (v) => String(v ?? "").trim().replace(/[\s\-().]/g, "");

// Username rules, the same as the API's App\Support\Student\StudentUsername.
export const USERNAME_MIN = 3;
export const USERNAME_MAX = 30;
/** The students.username column holds at most this many code points. */
const USERNAME_MAX_CODE_POINTS = 150;
/** The longest text the input takes, in UTF-16 units: room for 30 big emoji. */
export const USERNAME_INPUT_MAX_LENGTH = 2 * USERNAME_MAX_CODE_POINTS;

const EXTENDS = /^[\p{M}\p{Emoji_Modifier}\u200D\u{E0020}-\u{E007F}]$/u;
const FLAG_HALF = /^\p{Regional_Indicator}$/u;
const PLAIN = /^[a-z0-9._]$/;
const EMOJI =
  /^(?:\p{Extended_Pictographic}|\p{Regional_Indicator}|[0-9#*]\uFE0F?\u20E3)[\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\u200D\uFE0F\u20E3\u{E0020}-\u{E007F}]*$/u;

/**
 * The username split into what a person sees as single characters, so
 * "👩🏽‍💻" counts once. The same small splitter as the API (not
 * Intl.Segmenter, which Hermes lacks): marks and variation selectors, skin
 * tones, zero-width joiners, flag pairs and tag sequences extend the
 * character before them.
 */
export function usernameGraphemes(value) {
  const graphemes = [];
  let joinNext = false;
  for (const cp of String(value ?? "")) {
    const last = graphemes.length - 1;
    const extend =
      last >= 0 && (joinNext || EXTENDS.test(cp) || (FLAG_HALF.test(cp) && FLAG_HALF.test(graphemes[last])));
    if (extend) graphemes[last] += cp;
    else graphemes.push(cp);
    joinNext = cp === "\u200D";
  }
  return graphemes;
}

/** The first rule a (normalized) username breaks, as a message, or null. */
export function usernameProblem(u) {
  if (!u) return "Enter a username.";
  const g = usernameGraphemes(u);
  if (g.length < USERNAME_MIN) return "Your username needs at least 3 characters.";
  if (g.length > USERNAME_MAX || Array.from(u).length > USERNAME_MAX_CODE_POINTS)
    return "Your username can be at most 30 characters.";
  if (!g.every((c) => PLAIN.test(c) || EMOJI.test(c))) return "Use only letters, numbers, dots, underscores and emoji.";
  if (g[0] === "." || g[0] === "_") return "Start your username with a letter, number or emoji.";
  return null;
}

const NORMALIZE = { username: normalizeUsername, phone: normalizePhone };

/** The form's starting values from the profile (or the signed-in student). */
export const initialProfileValues = (student) => ({
  username: String(student?.username ?? ""),
  phone: String(student?.phone ?? ""),
});

/** Only the fields that really changed, cleaned up: { username?, phone? }. */
export function profileChanges(original, values) {
  const changes = {};
  for (const { key } of EDITABLE_FIELDS) {
    const next = NORMALIZE[key](values[key]);
    if (next !== NORMALIZE[key](original[key])) changes[key] = next;
  }
  return changes;
}

/** Field errors for the changed fields, matching the API's rules. */
export function validateProfileChanges(changes) {
  const errors = {};
  if ("username" in changes) {
    const problem = usernameProblem(changes.username);
    if (problem) errors.username = problem;
  }
  if ("phone" in changes) {
    const p = changes.phone;
    if (!p) errors.phone = "Enter your phone number.";
    else if (!/^\+?[0-9]{7,15}$/.test(p)) errors.phone = "Enter a valid phone number, with the country code if you have one.";
  }
  return errors;
}

/**
 * A failed PATCH -> { fields: { username?, phone? }, message }: Laravel's
 * field errors go next to their field; anything else is a general message
 * (null when the caller should use its own wording).
 */
export function profileUpdateError(error) {
  const data = error?.response?.data;
  const raw = error?.response?.status === 422 && data?.errors && typeof data.errors === "object" ? data.errors : {};
  const first = (v) => (Array.isArray(v) ? v.find((m) => typeof m === "string" && m.trim()) : typeof v === "string" ? v : null);
  const fields = {};
  for (const { key } of EDITABLE_FIELDS) {
    const m = first(raw[key]);
    if (m) fields[key] = m;
  }
  const other = Object.keys(raw)
    .filter((k) => !(k in fields) && !["title", "description", "path"].includes(k))
    .map((k) => first(raw[k]))
    .find(Boolean);
  return { fields, message: Object.keys(fields).length ? null : other ?? null };
}

/** "@jane.doe 🌻" for showing a username; "" when there is none. */
export const usernameHandle = (username) => {
  const u = String(username ?? "").trim().replace(/^@+/, "");
  return u ? `@${u}` : "";
};

/**
 * Home's greeting at `date` (local time): "Good morning, @jane.doe 🌻",
 * or just "Good evening" when the student has no username yet.
 */
export function greeting(date, username) {
  const h = date.getHours();
  const part = h < 5 ? "Good evening" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  const handle = usernameHandle(username);
  return handle ? `${part}, ${handle}` : part;
}
