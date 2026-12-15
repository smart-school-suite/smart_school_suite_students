// Lets an input ask the screen it sits in to scroll it into view above the
// keyboard. A screen that supports this (AuthScreen) provides `reveal`; an
// input calls it when it gets focus. Outside such a screen it does nothing.

import { createContext, useContext } from "react";

export const KeyboardRevealContext = createContext(null);

/** Returns a function that scrolls the focused input just above the keyboard. */
export function useRevealOnFocus() {
  return useContext(KeyboardRevealContext) ?? noop;
}

function noop() {}

