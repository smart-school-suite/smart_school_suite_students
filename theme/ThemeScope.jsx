// Dark mode is rolled out one screen at a time. A screen that supports it
// wraps itself in <ThemeScope>; shared components read their colours with
// useColors(), which gives the scope's palette, or the light one outside any
// scope. So a component shared with a screen that is not ready yet stays
// light there.

import { createContext, useContext, useMemo } from "react";
import { useResolvedScheme } from "../hooks/useThemePreference";
import { DARK, LIGHT } from "./palette";

const ThemeContext = createContext(LIGHT);

/** Gives its children the palette for `scheme`, or for the student's choice when no scheme is given. */
export function ThemeScope({ scheme, children }) {
  const chosen = useResolvedScheme();
  const palette = (scheme ?? chosen) === "dark" ? DARK : LIGHT;
  return <ThemeContext.Provider value={palette}>{children}</ThemeContext.Provider>;
}

export const useColors = () => useContext(ThemeContext);

/** Styles built from the palette, rebuilt only when the palette changes. */
export function useThemedStyles(factory) {
  const colors = useColors();
  return useMemo(() => factory(colors), [factory, colors]);
}
