// Checks and API error handling for the Change password screen.
import { getApiErrorMessage } from "./safe";
import { t } from "../i18n/t";

export const PASSWORD_MIN = 8;

export const EMPTY_PASSWORDS = { current: "", next: "", confirm: "" };

/** The live checklist under the new password. */
export const passwordRules = ({ current, next, confirm }) => [
  { id: "length", label: t("At least {0} characters", [PASSWORD_MIN]), met: next.length >= PASSWORD_MIN },
  { id: "different", label: t("Different from your current password"), met: next.length > 0 && next !== current },
  { id: "match", label: t("Both new passwords match"), met: next.length > 0 && next === confirm },
];

/** Field errors before sending: { current?, next?, confirm? }. */
export function validatePasswords({ current, next, confirm }) {
  const errors = {};
  if (!current) errors.current = t("Enter your current password.");
  if (!next) errors.next = t("Enter a new password.");
  else if (next.length < PASSWORD_MIN) errors.next = t("Use at least {0} characters.", [PASSWORD_MIN]);
  else if (current && next === current) errors.next = t("Choose a password you aren’t using now.");
  if (!confirm) errors.confirm = t("Type your new password again.");
  else if (next && confirm !== next) errors.confirm = t("This doesn’t match your new password.");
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
  if (status === 422) return { field: "current", message: t("That isn’t your current password.") };
  if (status === 409) return { field: "next", message: t("Choose a password you aren’t using now.") };
  return { field: null, message: getApiErrorMessage(error, t("Your password couldn’t be changed. Try again.")) };
}
