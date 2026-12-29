import { useQueryClient } from "@tanstack/react-query";
import { useRootNavigationState, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { useSelector } from "react-redux";
import authAxios from "../axios/authAxios";
import { markNotificationsRead } from "../services/notification";
import {
  createDeviceApiAdapter,
  refreshPushRegistration,
  registerForPushNotifications,
  setPushTokenOwner,
  setPushTokenSyncAdapter,
  startPushNotifications,
  startRealtimeNotifications,
  unregisterPushNotifications,
} from "../services/push";

// The token reaches the API through these endpoints (student/devices).
setPushTokenSyncAdapter(createDeviceApiAdapter(authAxios));

/**
 * Connects the push notification service to the app. Renders nothing.
 *
 * - Listens for notifications and taps for as long as the app runs.
 * - After sign-in (or at start-up with a saved session) asks for notification
 *   permission and gets the FCM token; on sign-out removes it.
 * - While the app is open and the student signed in, listens on their Ably
 *   channel for realtime in-app notifications (shown once, even when FCM
 *   delivers the same one).
 * - A new notification refreshes the notifications list and the bell's
 *   unread count, and Home's announcements, exams, elections or events when
 *   it is about them.
 * - A tap opens the notification's screen once navigation is ready and the
 *   student is signed in. A tap while signed out waits until they sign in.
 */
/**
 * Other lists a notification makes stale, by its type (the API's machine
 * name, e.g. "announcement", "exam_timetable_published"): Home's
 * announcements, upcoming exam, elections and events refresh as soon as one
 * arrives.
 */
export function queriesToRefresh(notification) {
  const hint = `${notification?.type ?? ""} ${notification?.data?.category ?? ""}`.toLowerCase();
  const keys = [["notifications"]];
  if (hint.includes("announcement")) keys.push(["announcements"]);
  if (/exam|resit/.test(hint)) keys.push(["exams"]);
  // A published or changed exam timetable: the exam screens and Home's swap.
  if (/exam_timetable|timetable/.test(hint) && /exam|resit/.test(hint)) keys.push(["exam-timetable"]);
  if (/election|candidacy|vote/.test(hint)) keys.push(["elections"]);
  if (hint.includes("event")) keys.push(["events"]);
  return keys;
}

export default function PushNotificationsBridge() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const navigationReady = Boolean(useRootNavigationState()?.key);
  const isAuthenticated = useSelector((state) => Boolean(state.auth?.isAuthenticated));
  const studentId = useSelector((state) => state.auth?.user?.id ?? null);
  const [pendingRoute, setPendingRoute] = useState(null);

  useEffect(
    () =>
      startPushNotifications({
        onReceive: (notification) =>
          queriesToRefresh(notification).forEach((queryKey) => queryClient.invalidateQueries({ queryKey })),
        onOpen: (notification) => {
          setPendingRoute(notification.route);
          // Opening it is reading it.
          const done = () => queryClient.invalidateQueries({ queryKey: ["notifications"] });
          if (notification.id) markNotificationsRead([notification.id]).catch(() => {}).finally(done);
          else done();
        },
      }),
    [queryClient],
  );

  // Signed in: ask for permission once and send the token for this
  // student (a different student on the same phone sends it again).
  // Signed out: take the token off the server so this phone stops
  // getting the previous student's notifications.
  const wasAuthenticated = useRef(isAuthenticated);
  useEffect(() => {
    setPushTokenOwner(isAuthenticated ? studentId : null);
    if (isAuthenticated) {
      registerForPushNotifications({ prompt: true }).catch(() => {});
    } else if (wasAuthenticated.current) {
      unregisterPushNotifications().catch(() => {});
    }
    wasAuthenticated.current = isAuthenticated;
  }, [isAuthenticated, studentId]);

  // Back in the foreground: the permission may have changed in the phone's
  // settings, and the server may have dropped the token (it is re-sent at
  // most once a day when nothing changed). Never prompts.
  useEffect(() => {
    if (!isAuthenticated) return undefined;
    const sub = AppState.addEventListener("change", (next) => {
      if (next === "active") refreshPushRegistration().catch(() => {});
    });
    return () => sub.remove();
  }, [isAuthenticated]);

  // Realtime notifications over Ably, for the signed-in student only. A new
  // student (or a sign-out) closes the old connection.
  useEffect(() => {
    if (!isAuthenticated || !studentId) return undefined;
    return startRealtimeNotifications({
      http: authAxios,
      studentId,
      onResync: () => {
        queryClient.invalidateQueries({ queryKey: ["notifications"] });
        // A timetable change may have been missed while disconnected.
        queryClient.invalidateQueries({ queryKey: ["exam-timetable"] });
      },
    });
  }, [isAuthenticated, studentId, queryClient]);

  useEffect(() => {
    if (!pendingRoute || !navigationReady || !isAuthenticated) return undefined;
    // After this commit: on sign-in AppContent first sends the student to
    // Home, and the notification's screen should open on top of it.
    const timer = setTimeout(() => {
      router.push(pendingRoute);
      setPendingRoute(null);
    }, 0);
    return () => clearTimeout(timer);
  }, [pendingRoute, navigationReady, isAuthenticated, router]);

  return null;
}
