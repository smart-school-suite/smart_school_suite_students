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

// Turns an axios error into a message that can be shown to the user.
export const getApiErrorMessage = (
  error,
  fallback = "Something went wrong. Please try again."
) => {
  if (!error) return fallback;

  // No response at all: offline, server down, timeout or wrong API address.
  if (error.response === undefined) {
    if (error.code === "ECONNABORTED") {
      return "The server took too long to respond. Please try again.";
    }
    return "Unable to reach the server. Check your internet connection and try again.";
  }

  const data = error.response?.data;
  if (data && typeof data === "object") {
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
