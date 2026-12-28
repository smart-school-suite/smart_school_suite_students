// t(): the text in the app's current language. Plain module (no React
// Native imports) so the utils that use it still run in the Node tests.
//
// English is the key; i18n/fr.js maps it to French. A text with no French
// entry shows in English.
//
//   t("Welcome back")
//   t("{0} days left", [days])      // {0}, {1}… are filled in from the list

import fr from "./fr";

const DICTIONARIES = { fr };
let current = "en";

/** Set by i18n/index.js, which keeps the student's choice. */
export const setCurrentLanguage = (language) => {
  current = language;
};
export const currentLanguage = () => current;

const fill = (text, values) => {
  if (values == null) return text;
  const list = Array.isArray(values) ? values : [values];
  return text.replace(/\{(\d+)\}/g, (match, i) => (list[i] === undefined || list[i] === null ? "" : String(list[i])));
};

/** The text in the current language, with {0}, {1}… filled in. */
export function t(text, values) {
  if (typeof text !== "string") return text;
  return fill(DICTIONARIES[current]?.[text] ?? text, values);
}

/** The locale for dates and numbers: "fr-FR" or "en-GB". */
export const dateLocale = () => (current === "fr" ? "fr-FR" : "en-GB");

/**
 * A count with its word: tn(3, "{0} day", "{0} days") → "3 days".
 * French uses the singular for 0 and 1, English only for 1. {1}, {2}… come
 * from values; shown is what {0} displays (a formatted number, say).
 */
export function tn(count, one, many, values = [], shown = count) {
  const n = Number(count);
  const singular = current === "fr" ? Math.abs(n) < 2 : Math.abs(n) === 1;
  return t(singular ? one : many, [shown, ...values]);
}
