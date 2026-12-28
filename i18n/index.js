// The app's languages: English (the default) and French.
//
// Texts are written in English in the code and passed through t(): English
// is the key, and i18n/fr.js maps it to French. A text with no French entry
// shows in English, so nothing is ever blank.
//
//   t("Welcome back")
//   t("{0} days left", [days])      // {0}, {1}… are filled in from the list
//
// The choice is kept on the device (like dark mode). Changing it re-renders
// the app from its root layout, so every t() runs again in the new language.
// Texts the school types in (announcements, course names…) and messages
// from the server are shown as they come.

import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";
import { setCurrentLanguage } from "./t";

export { dateLocale, t } from "./t";

const KEY = "sss.language";
export const LANGUAGES = ["en", "fr"];
export const DEFAULT_LANGUAGE = "en";

let language = DEFAULT_LANGUAGE;
let loaded = false;
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());

// Read the saved choice once, at start-up. The splash screen waits for it
// (useLanguageReady), so a French student never sees English first.
AsyncStorage.getItem(KEY)
  .then((saved) => {
    if (LANGUAGES.includes(saved)) {
      language = saved;
      setCurrentLanguage(saved);
    }
  })
  .catch(() => {})
  .finally(() => {
    loaded = true;
    emit();
  });

export function setLanguage(next) {
  if (!LANGUAGES.includes(next) || next === language) return;
  language = next;
  setCurrentLanguage(next);
  emit();
  AsyncStorage.setItem(KEY, next).catch(() => {});
}

export const getLanguage = () => language;

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const readLanguage = () => language;
const readLoaded = () => loaded;

/** "en" | "fr", re-rendering when it changes. */
export function useLanguage() {
  return useSyncExternalStore(subscribe, readLanguage, readLanguage);
}

/** True once the saved language has been read. */
export function useLanguageReady() {
  return useSyncExternalStore(subscribe, readLoaded, readLoaded);
}

/** Each language's name in its own language, for the picker. */
export const LANGUAGE_NAMES = { en: "English", fr: "Français" };
