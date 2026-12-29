import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { AppState, Linking } from "react-native";
import { getPushState, registerForPushNotifications, subscribePushState } from "../services/push";
import { getPermission } from "../services/push/localNotifications";

/**
 * The phone's notification permission, kept current: read on focus and
 * when the app comes back (the student may have changed it in the phone's
 * settings). `allow` asks when the phone still can, else opens settings.
 */
export function usePushPermission() {
  const [permission, setPermission] = useState(() => getPushState().permission);
  const [canAskAgain, setCanAskAgain] = useState(true);
  const [delivery, setDelivery] = useState(() => ({ registered: getPushState().registered, problem: getPushState().problem }));

  const refresh = useCallback(async () => {
    try {
      const p = await getPermission();
      setPermission(p.status);
      setCanAskAgain(p.canAskAgain !== false);
    } catch {
      setPermission("unavailable");
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  useEffect(() => {
    const unsubscribe = subscribePushState((s) => {
      setPermission(s.permission);
      setDelivery({ registered: s.registered, problem: s.problem });
    });
    const sub = AppState.addEventListener("change", (next) => {
      if (next === "active") refresh();
    });
    return () => {
      unsubscribe();
      sub.remove();
    };
  }, [refresh]);

  const allow = useCallback(async () => {
    if (permission === "undetermined" && canAskAgain) {
      // Also gets the device token and sends it to the server.
      await registerForPushNotifications({ prompt: true });
      await refresh();
    } else {
      await Linking.openSettings();
    }
  }, [permission, canAskAgain, refresh]);

  /** Sends the token to the server again now (Settings > Notifications). */
  const reconnect = useCallback(() => registerForPushNotifications({ prompt: false, force: true }), []);

  return { permission, allow, refresh, reconnect, registered: delivery.registered, problem: delivery.problem };
}
