import { useIsFocused } from "expo-router";
import { useCallback, useEffect, useRef } from "react";
import { AppState } from "react-native";

// On screen this long is seen: a fling straight past it doesn't count. Timed
// here because the list's own minimumViewTime starts over whenever its data
// changes, which marking others read does, and then misses rows.
const SEEN_MS = 250;
const VIEWABILITY = { itemVisiblePercentThreshold: 50, minimumViewTime: 0 };

/**
 * List props that call `markRead(ids)` with the notifications scrolled into
 * view. Only while the student is looking at the screen: one that arrives
 * behind another screen waits until they are back.
 */
export function useSeenNotifications(markRead) {
  const focused = useIsFocused();
  const looking = useRef(focused);
  // Since when each row has been on screen: id -> ms.
  const onScreen = useRef(new Map());
  const timer = useRef(null);

  const see = useCallback(() => {
    clearTimeout(timer.current);
    if (!looking.current || AppState.currentState !== "active") return;
    const now = Date.now();
    const rows = [...onScreen.current];
    const next = Math.min(...rows.map(([, since]) => since + SEEN_MS).filter((at) => at > now));
    if (Number.isFinite(next)) timer.current = setTimeout(see, next - now);
    markRead(rows.filter(([, since]) => since + SEEN_MS <= now).map(([id]) => id));
  }, [markRead]);

  useEffect(() => {
    looking.current = focused;
    see();
  }, [focused, see]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", see);
    return () => {
      subscription.remove();
      clearTimeout(timer.current);
    };
  }, [see]);

  // A list doesn't accept a new one of these while it is mounted.
  const onViewableItemsChanged = useRef(({ viewableItems }) => {
    const now = Date.now();
    const shown = viewableItems.filter(({ isViewable, item }) => isViewable && item?.id).map(({ item }) => item.id);
    onScreen.current = new Map(shown.map((id) => [id, onScreen.current.get(id) ?? now]));
    see();
  }).current;

  return { viewabilityConfig: VIEWABILITY, onViewableItemsChanged };
}
