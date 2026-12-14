// FCM messages received while the app is in the background or quit. Set up
// in index.js, before the app renders, so Android can run it headless.
//
// - A notification message (with a `notification` block) is shown by the
//   system; it is only recorded so a copy arriving later is not shown again.
// - A data-only message is shown by the app (when it has text), so the
//   server can send either kind.

import { setFcmBackgroundHandler } from "./firebase";
import { presentLocalNotification } from "./localNotifications";
import { fromRemoteMessage } from "./payload";
import { notificationDeduper } from "./pushService";

export async function handleBackgroundMessage(message) {
  const n = fromRemoteMessage(message, "fcm");
  if (!n.displayable) return; // silent: nothing to show or remember
  const first = await notificationDeduper.claim(n.key);
  const shownBySystem = Boolean(message?.notification?.title || message?.notification?.body);
  if (first && !shownBySystem) await presentLocalNotification(n);
}

export function registerBackgroundMessageHandler() {
  setFcmBackgroundHandler(handleBackgroundMessage);
}
