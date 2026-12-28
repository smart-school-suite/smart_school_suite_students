// Notifications the app shows itself (the foreground copy of an FCM message,
// a data-only message, a future Ably message), the Android channel they use,
// and the notification permission. Built on expo-notifications. Android and
// iOS only: the web build uses the stub in localNotifications.js.

import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { LOCAL_MARKER, toLocalData } from "./payload";
import { t } from "../../i18n/t";


// Must match messaging_android_notification_channel_id in firebase.json, so
// notifications FCM shows while the app is in the background use it too.
export const ANDROID_CHANNEL_ID = "sss-general";

/**
 * Creates (or updates) the Android channel. Safe to call often; Android only
 * changes the name and description of an existing channel.
 */
export async function ensureAndroidChannel() {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
    name: "School updates",
    description: t("Results, timetables, fees, elections and announcements from your school."),
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: "#0EA7E9",
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PRIVATE,
    showBadge: true,
  });
}

/**
 * How notifications behave while the app is open. Remote notifications are
 * not shown by the system then: the app shows its own copy (after checking
 * for duplicates), so each notification appears once.
 */
export function configureForegroundPresentation() {
  Notifications.setNotificationHandler({
    handleNotification: async (notification) => {
      const isOurs = Boolean(notification?.request?.content?.data?.[LOCAL_MARKER]);
      const isRemote = notification?.request?.trigger?.type === "push";
      const show = isOurs || !isRemote;
      return { shouldShowBanner: show, shouldShowList: show, shouldPlaySound: show, shouldSetBadge: false };
    },
  });
}

/** Shows a notification now. */
export async function presentLocalNotification(n) {
  await ensureAndroidChannel();
  return Notifications.scheduleNotificationAsync({
    content: {
      title: n.title,
      body: n.body || undefined,
      data: toLocalData(n),
      sound: "default",
    },
    trigger: Platform.OS === "android" ? { channelId: ANDROID_CHANNEL_ID } : null,
  });
}

/** "granted", "provisional" (iOS quiet delivery), "denied" or "undetermined". */
const toStatus = (p) => {
  if (!p) return "unavailable";
  const ios = p.ios?.status;
  if (ios === Notifications.IosAuthorizationStatus.PROVISIONAL) return "provisional";
  if (p.granted || ios === Notifications.IosAuthorizationStatus.AUTHORIZED || ios === Notifications.IosAuthorizationStatus.EPHEMERAL)
    return "granted";
  return p.status === "denied" ? "denied" : "undetermined";
};

export async function getPermission() {
  const p = await Notifications.getPermissionsAsync();
  return { status: toStatus(p), canAskAgain: p.canAskAgain !== false };
}

/**
 * Asks for permission if it can still be asked. On Android 13+ this is the
 * POST_NOTIFICATIONS prompt, which needs a channel to exist first; older
 * Android versions grant it at install.
 */
export async function requestPermission() {
  await ensureAndroidChannel();
  const current = await getPermission();
  if (current.status === "granted" || current.status === "provisional" || !current.canAskAgain) return current;
  const p = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowBadge: true, allowSound: true },
  });
  return { status: toStatus(p), canAskAgain: p.canAskAgain !== false };
}

/** Taps on any notification (shown by the app or by the system), while the app runs. */
export function onNotificationTapped(listener) {
  const sub = Notifications.addNotificationResponseReceivedListener((response) => {
    if (response.actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER) listener(response);
  });
  return () => sub.remove();
}

/** The tap that opened the app, if it was a notification; then forgets it. */
export async function takeLaunchNotificationTap() {
  const response = await Notifications.getLastNotificationResponseAsync();
  if (response) await Notifications.clearLastNotificationResponseAsync().catch(() => {});
  return response && response.actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER ? response : null;
}

/**
 * The data of a tapped notification: what the app attached to its own
 * notifications, or the FCM data of a remote one (iOS: the APNs userInfo;
 * Android: the RemoteMessage).
 */
export function tappedNotificationData(response) {
  const request = response?.notification?.request;
  const content = request?.content ?? {};
  const trigger = request?.trigger;
  const remote = trigger?.type === "push" ? trigger.remoteMessage?.data ?? trigger.payload ?? {} : {};
  return {
    data: { ...remote, ...(content.data ?? {}) },
    title: content.title ?? null,
    body: content.body ?? null,
    messageId: trigger?.remoteMessage?.messageId ?? remote["gcm.message_id"] ?? null,
  };
}
