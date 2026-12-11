// The student's dark mode choice: "system" (follow the device), "light" or
// "dark". Kept on the device, and shared by every screen through one small
// store so a change in Settings shows at once wherever dark mode is on.

import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";
import { useColorScheme } from "react-native";

const KEY = "sss.themePreference";
const CHOICES = ["system", "light", "dark"];

let preference = "system";
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());

// Read the saved choice once, at start-up.
AsyncStorage.getItem(KEY)
  .then((saved) => {
    if (CHOICES.includes(saved) && saved !== preference) {
      preference = saved;
      emit();
    }
  })
  .catch(() => {});

export function setThemePreference(next) {
  if (!CHOICES.includes(next) || next === preference) return;
  preference = next;
  emit();
  AsyncStorage.setItem(KEY, next).catch(() => {});
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const read = () => preference;

/** "system" | "light" | "dark" */
export function useThemePreference() {
  return useSyncExternalStore(subscribe, read, read);
}

/** "light" | "dark": the choice, with "system" resolved from the device. */
export function useResolvedScheme() {
  const choice = useThemePreference();
  const device = useColorScheme();
  if (choice === "system") return device === "dark" ? "dark" : "light";
  return choice;
}
