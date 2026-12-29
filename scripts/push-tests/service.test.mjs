import test from "node:test";
import assert from "node:assert/strict";
globalThis.__DEV__ = false;
const { h } = await import("./mocks/firebase.mjs");
const { l } = await import("./mocks/local.mjs");
const storage = (await import("./mocks/asyncStorage.mjs")).default;
const svc = await import("./pushService.mjs");
const bg = await import("./background.mjs");
const sync = await import("./tokenSync.mjs");
bg.registerBackgroundMessageHandler(); // what index.js does at start-up
const tick = () => new Promise((r) => setTimeout(r, 10));
const UUID = "4a7c-uuid-1";

const received = [], opened = [];
const stop = svc.startPushNotifications({ onReceive: (n, meta) => received.push([n.key, n.source, meta.duplicate]), onOpen: (n) => opened.push([n.key, n.route]) });

test("foreground: FCM first, then the same notification over Ably -> one banner", async () => {
  l.presented.length = 0; received.length = 0;
  await h.onMessage({ messageId: "0:1", notification: { title: "Results out", body: "Mid term" }, data: { notification_id: UUID, type: "exam_results_available", exam_id: "e1" } });
  const first = await svc.receiveRealtimeNotification({ id: UUID, type: "App\\Notifications\\ExamResultsAvailable", title: "Results out", body: "Mid term" });
  assert.equal(first, false);
  assert.equal(l.presented.length, 1);
  assert.deepEqual(received, [[`n:${UUID}`, "fcm", false], [`n:${UUID}`, "realtime", true]]);
});

test("foreground: Ably first, then FCM -> one banner", async () => {
  l.presented.length = 0;
  await svc.receiveRealtimeNotification({ id: "u-2", title: "Fee reminder", body: "Pay" });
  await h.onMessage({ messageId: "0:2", notification: { title: "Fee reminder", body: "Pay" }, data: { notification_id: "u-2" } });
  assert.equal(l.presented.length, 1);
  assert.equal(l.presented[0].source, "realtime");
});

test("FCM redelivers the same message -> shown once", async () => {
  l.presented.length = 0;
  const msg = { messageId: "0:3", data: { title: "Timetable", body: "Out now" } };
  await h.onMessage(msg); await h.onMessage(msg);
  assert.equal(l.presented.length, 1);
});

test("silent data message refreshes data but shows nothing", async () => {
  l.presented.length = 0; received.length = 0;
  await h.onMessage({ messageId: "0:4", data: { type: "sync", notification_id: "u-4" } });
  assert.equal(l.presented.length, 0);
  assert.equal(received.length, 1);
  await bg.handleBackgroundMessage({ messageId: "0:4b", data: { notification_id: "u-4", silent: "true", title: "x" } });
  // a visible copy of the same notification is still shown
  await svc.receiveRealtimeNotification({ id: "u-4", title: "Timetable updated", body: "See changes" });
  assert.equal(l.presented.length, 1);
});

test("background: notification message is left to the system; Ably copy later is not shown", async () => {
  l.presented.length = 0;
  await h.bg({ messageId: "0:5", notification: { title: "Exam timetable", body: "x" }, data: { notification_id: "u-5" } });
  assert.equal(l.presented.length, 0);
  await svc.receiveRealtimeNotification({ id: "u-5", title: "Exam timetable", body: "x" });
  assert.equal(l.presented.length, 0);
});

test("background: data-only message is shown by the app, once", async () => {
  l.presented.length = 0;
  const msg = { messageId: "0:6", data: { notification_id: "u-6", title: "Fees", body: "Due", type: "fee" } };
  await bg.handleBackgroundMessage(msg); await bg.handleBackgroundMessage(msg);
  assert.equal(l.presented.length, 1);
  await h.onMessage(msg); // app comes to the foreground and FCM/Ably repeats it
  assert.equal(l.presented.length, 1);
});

test("one tap reported by Firebase and by expo-notifications opens once", async () => {
  opened.length = 0;
  h.onOpened({ messageId: "0:7", notification: { title: "Grades" }, data: { notification_id: "u-7", type: "exam_results_available", exam_id: "e7" } });
  l.tap({ data: { notification_id: "u-7", type: "exam_results_available", exam_id: "e7", "gcm.message_id": "0:7" }, title: "Grades", messageId: "0:7" });
  await tick();
  assert.deepEqual(opened, [["n:u-7", "/exam/exam-result/e7"]]);
});

test("tapping the app's own copy opens its route; a tapped notification is not shown again over Ably", async () => {
  opened.length = 0; l.presented.length = 0;
  await svc.receiveRealtimeNotification({ id: "u-8", type: "App\\Notifications\\TimetableAvailable", title: "Timetable", body: "Ready" });
  const local = l.presented[0];
  l.tap({ data: { ...local.data, __sss_key: local.key, route: local.route }, title: local.title });
  assert.deepEqual(opened, [["n:u-8", "/Schedule"]]);
  h.onOpened({ messageId: "0:9", notification: { title: "New" }, data: { notification_id: "u-9", type: "fee" } });
  await tick();
  await svc.receiveRealtimeNotification({ id: "u-9", title: "New", body: "" });
  assert.equal(l.presented.length, 1);
});

test("token: kept, refreshed, synced through an adapter only once per token, removed on sign-out", async () => {
  const calls = [];
  sync.setPushTokenSyncAdapter({ register: async (r) => calls.push(["register", r.token, r.platform, r.device_name, r.app_version]), unregister: async (r) => calls.push(["unregister", r.token]) });
  const res = await svc.registerForPushNotifications({ prompt: true });
  assert.deepEqual(res, { permission: "granted", token: "tok-1" });
  await svc.registerForPushNotifications({ prompt: false }); // same token: not sent again
  h.onRefresh("tok-2"); await tick();
  assert.equal(svc.getPushState().token, "tok-2");
  assert.equal(await storage.getItem("push.fcmToken"), "tok-2");
  await svc.unregisterPushNotifications();
  assert.deepEqual(calls, [["register", "tok-1", "android", "Test Phone", "1.0.0"], ["register", "tok-2", "android", "Test Phone", "1.0.0"], ["unregister", "tok-2"]]);
  assert.equal(h.deleted, 1);
  assert.equal(await storage.getItem("push.fcmToken"), null);
  assert.equal(svc.getPushState().token, null);
  sync.setPushTokenSyncAdapter(null);
});

test("token: sent again for another student, after a day, and when forced; a failure is reported", async () => {
  const calls = [];
  let fail = false;
  sync.setPushTokenSyncAdapter({
    register: async (r) => {
      if (fail) throw new Error("offline");
      calls.push(r.token);
    },
    unregister: async () => {},
  });
  sync.setPushTokenOwner("stu-a");
  const t0 = 1_000_000;
  assert.deepEqual(await sync.syncToken("tok-o", { now: t0 }), { ok: true, sent: true });
  assert.deepEqual(await sync.syncToken("tok-o", { now: t0 + 1000 }), { ok: true, sent: false });
  sync.setPushTokenOwner("stu-b"); // another student signs in on the phone
  assert.equal((await sync.syncToken("tok-o", { now: t0 + 2000 })).sent, true);
  assert.equal((await sync.syncToken("tok-o", { now: t0 + 2000 + sync.RESYNC_AFTER_MS })).sent, true, "re-sent after a day");
  assert.equal((await sync.syncToken("tok-o", { force: true, now: t0 + 2000 + sync.RESYNC_AFTER_MS })).sent, true);
  assert.equal(calls.length, 4);
  assert.equal((await sync.getLastSync()).owner, "stu-b");

  fail = true;
  const failed = await sync.syncToken("tok-new");
  assert.equal(failed.ok, false);
  assert.ok(failed.error);

  // The service reports it, and a later return to the app retries it.
  h.token = "tok-new";
  await svc.registerForPushNotifications({ prompt: false });
  assert.deepEqual([svc.getPushState().registered, svc.getPushState().problem], [false, "not-registered"]);
  fail = false;
  await svc.refreshPushRegistration();
  assert.deepEqual([svc.getPushState().registered, svc.getPushState().problem], [true, null]);
  assert.equal(calls.at(-1), "tok-new");
  sync.setPushTokenOwner(null);
  sync.setPushTokenSyncAdapter(null);
});

test("no FCM token is reported as a problem", async () => {
  h.token = null;
  await svc.registerForPushNotifications({ prompt: false });
  assert.equal(svc.getPushState().problem, "no-token");
  h.token = "tok-1";
});

test("the API adapter registers on student/devices and unregisters with token and device id", async () => {
  const { createDeviceApiAdapter } = await import("./deviceApi.mjs");
  const posts = [];
  const http = { post: async (url, body, options) => posts.push([url, body, options?.timeout ?? null]) };
  const adapter = createDeviceApiAdapter(http);
  const registration = await sync.buildDeviceRegistration("tok-api");
  await adapter.register(registration);
  await adapter.unregister(registration);
  assert.equal(posts[0][0], "student/devices");
  assert.deepEqual(Object.keys(posts[0][1]).sort(), ["app_build", "app_version", "device_id", "device_model", "device_name", "os_version", "platform", "provider", "token"]);
  assert.deepEqual(posts[1], ["student/devices/unregister", { token: "tok-api", device_id: registration.device_id }, 5000]);
});

test("sign-out: the device is removed on the server once, before the session ends", async () => {
  const calls = [];
  h.token = "tok-5";
  sync.setPushTokenSyncAdapter({ register: async (r) => calls.push(["register", r.token]), unregister: async (r) => calls.push(["unregister", r.token]) });
  await svc.registerForPushNotifications({ prompt: false });
  await svc.forgetDeviceOnServer(); // logout, while the bearer token is valid
  await svc.unregisterPushNotifications(); // the bridge, after the session is cleared
  assert.deepEqual(calls, [["register", "tok-5"], ["unregister", "tok-5"]]);
  sync.setPushTokenSyncAdapter(null);
});

test("without an adapter the token is kept locally and nothing is sent", async () => {
  h.token = "tok-3";
  const res = await svc.registerForPushNotifications();
  assert.equal(res.token, "tok-3");
  assert.equal(await storage.getItem("push.syncedRegistration"), null);
});

test("stop removes the listeners", () => {
  stop();
  assert.equal(h.onMessage, null);
  assert.equal(l.tap, null);
});
