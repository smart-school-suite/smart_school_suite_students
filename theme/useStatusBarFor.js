import { useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback } from "react";

/** While the screen is in front, the status bar text suits its background. */
export function useStatusBarFor(palette) {
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle(palette.statusBar);
      return () => setStatusBarStyle("auto");
    }, [palette.statusBar]),
  );
}
