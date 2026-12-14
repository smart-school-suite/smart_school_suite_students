// Stand-in for firebase.native.js on the web build: Firebase Cloud Messaging
// is only set up for the Android and iOS apps, so every call is a no-op.

export const isFirebaseAvailable = () => false;
export const getFcmToken = async () => null;
export const deleteFcmToken = async () => {};
export const onFcmTokenRefresh = () => () => {};
export const onFcmForegroundMessage = () => () => {};
export const onFcmNotificationOpened = () => () => {};
export const getFcmInitialNotification = async () => null;
export const setFcmBackgroundHandler = () => {};
