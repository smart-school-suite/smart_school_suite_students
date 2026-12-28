import { t } from "../i18n/t";
// Small helpers that keep screens from crashing on missing or malformed API data.

export const asArray = (value) => (Array.isArray(value) ? value : []);

export const safeJsonParse = (value, fallback = null) => {
  if (value === null || value === undefined || value === "") return fallback;
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

// The { title, description, path } the API sends with its own errors.
const structuredError = (data) => {
  const errors = data?.errors;
  if (!errors || typeof errors !== "object" || Array.isArray(errors)) return null;
  const text = (v) => (typeof v === "string" && v.trim() ? v.trim() : null);
  const title = text(errors.title);
  const description = text(errors.description);
  return title || description ? { title, description } : null;
};

// Turns an axios error into a message that can be shown to the user.
export const getApiErrorMessage = (
  error,
  fallback = t("Something went wrong. Please try again.")
) => {
  if (!error) return fallback;

  // No response at all: offline, server down, timeout or wrong API address.
  if (error.response === undefined) {
    if (error.code === "ECONNABORTED") {
      return t("The server took too long to respond. Please try again.");
    }
    return t("Unable to reach the server. Check your internet connection and try again.");
  }

  const data = error.response?.data;
  if (data && typeof data === "object") {
    // Our own errors: { message, errors: { title, description, path } }
    const structured = structuredError(data);
    if (structured?.description) return structured.description;
    // Laravel validation errors: { errors: { field: ["message"] } }
    if (data.errors && typeof data.errors === "object") {
      const first = Object.values(data.errors).flat().find(Boolean);
      if (typeof first === "string" && first.trim()) return first;
    }
    if (typeof data.message === "string" && data.message.trim()) {
      return data.message;
    }
  }

  return fallback;
};

export const isValidEmail = (email) =>
  typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

// Everything an error screen needs: what went wrong, in words, and which
// kind of failure it was ("offline", "notFound" or "server").
export const describeApiError = (error) => {
  if (error && error.response === undefined) {
    return {
      kind: "offline",
      title: error.code === "ECONNABORTED" ? t("This is taking too long") : t("You seem to be offline"),
      message: getApiErrorMessage(error),
    };
  }

  const status = error?.response?.status;
  const structured = structuredError(error?.response?.data);
  return {
    kind: status === 404 ? "notFound" : "server",
    title: structured?.title ?? (status === 404 ? t("Nothing here") : t("Something went wrong")),
    message: getApiErrorMessage(error, t("We could not load this information.")),
  };
};
