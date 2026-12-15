// The details a student can change about themselves (PATCH
// auth/student/profile). The API only accepts these fields; add to the
// list here when the API's UpdateStudentProfileService::EDITABLE grows.
// Kept free of imports so it can be tested in Node.

export const EDITABLE_FIELDS = [
  {
    key: "username",
    label: "Username",
    hint: "3 to 30 characters: letters, numbers, dots and underscores.",
    placeholder: "e.g. jane.doe",
  },
  {
    key: "phone",
    label: "Phone number",
    hint: "Include your country code, e.g. +237 6 77 12 34 56.",
    placeholder: "+237 6 77 12 34 56",
  },
];

/** The same clean-up the API does before checking. */
export const normalizeUsername = (v) => String(v ?? "").trim().toLowerCase();
export const normalizePhone = (v) => String(v ?? "").trim().replace(/[\s\-().]/g, "");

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
    const u = changes.username;
    if (!u) errors.username = "Enter a username.";
    else if (u.length < 3) errors.username = "Your username needs at least 3 characters.";
    else if (u.length > 30) errors.username = "Your username can be at most 30 characters.";
    else if (!/^[a-z0-9][a-z0-9._]*$/.test(u))
      errors.username = "Use only letters, numbers, dots and underscores, starting with a letter or number.";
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
