export const h = { onMessage: null, onRefresh: null, onOpened: null, bg: null, token: "tok-1", initial: null, deleted: 0 };
export const isFirebaseAvailable = () => true;
export const getFcmToken = async () => h.token;
export const deleteFcmToken = async () => { h.deleted += 1; };
export const onFcmTokenRefresh = (fn) => { h.onRefresh = fn; return () => { h.onRefresh = null; }; };
export const onFcmForegroundMessage = (fn) => { h.onMessage = fn; return () => { h.onMessage = null; }; };
export const onFcmNotificationOpened = (fn) => { h.onOpened = fn; return () => { h.onOpened = null; }; };
export const getFcmInitialNotification = async () => h.initial;
export const setFcmBackgroundHandler = (fn) => { h.bg = fn; };
