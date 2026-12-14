// Stand-in for localNotifications.native.js on the web build, where the app
// shows no system notifications. Keeps expo-notifications out of the web
// bundle.

export const ANDROID_CHANNEL_ID = "sss-general";
export const ensureAndroidChannel = async () => {};
export const configureForegroundPresentation = () => {};
export const presentLocalNotification = async () => null;
export const getPermission = async () => ({ status: "unavailable", canAskAgain: false });
export const requestPermission = async () => ({ status: "unavailable", canAskAgain: false });
export const onNotificationTapped = () => () => {};
export const takeLaunchNotificationTap = async () => null;
export const tappedNotificationData = () => ({ data: {}, title: null, body: null, messageId: null });
