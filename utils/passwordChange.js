// Checks and API error handling for the Change password screen.
import { getApiErrorMessage } from "./safe";

export const PASSWORD_MIN = 8;

export const EMPTY_PASSWORDS = { current: "", next: "", confirm: "" };

/** The live checklist under the new password. */
export const passwordRules = ({ current, next, confirm }) => [
  { id: "length", label: `At least ${PASSWORD_MIN} characters`, met: next.length >= PASSWORD_MIN },
  { id: "different", label: "Different from your current password", met: next.length > 0 && next !== current },
  { id: "match", label: "Both new passwords match", met: next.length > 0 && next === confirm },
];

/** Field errors before sending: { current?, next?, confirm? }. */
export function validatePasswords({ current, next, confirm }) {
  const errors = {};
  if (!current) errors.current = "Enter your current password.";
  if (!next) errors.next = "Enter a new password.";
  else if (next.length < PASSWORD_MIN) errors.next = `Use at least ${PASSWORD_MIN} characters.`;
  else if (current && next === current) errors.next = "Choose a password you aren’t using now.";
  if (!confirm) errors.confirm = "Type your new password again.";
  else if (next && confirm !== next) errors.confirm = "This doesn’t match your new password.";
  return errors;
}

/**
 * An error from POST auth/student/password/change -> where to show it:
 * { field: "current" | "next" | null, message }.
 * 422 with Laravel field errors -> that field; 422 otherwise means the
 * current password is wrong; 409 means the new one is the current one.
 */
export function passwordChangeError(error) {
  const status = error?.response?.status;
  const data = error?.response?.data;
  const fields = data?.errors && typeof data.errors === "object" ? data.errors : {};
  const first = (v) => (Array.isArray(v) ? v.find((m) => typeof m === "string" && m.trim()) : null);

  if (status === 422 && first(fields.new_password)) return { field: "next", message: first(fields.new_password) };
  if (status === 422 && first(fields.current_password)) return { field: "current", message: first(fields.current_password) };
  if (status === 422) return { field: "current", message: "That isn’t your current password." };
  if (status === 409) return { field: "next", message: "Choose a password you aren’t using now." };
  return { field: null, message: getApiErrorMessage(error, "Your password couldn’t be changed. Try again.") };
}
