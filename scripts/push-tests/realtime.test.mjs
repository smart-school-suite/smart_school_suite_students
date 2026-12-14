import test from "node:test";
import assert from "node:assert/strict";
globalThis.__DEV__ = false;
const ably = await import("./mocks/ably.mjs");
const { l } = await import("./mocks/local.mjs");
const svc = await import("./pushService.mjs");
const rt = await import("./realtime.mjs");
const tick = () => new Promise((r) => setTimeout(r, 10));

const EVENT = "Illuminate\\Notifications\\Events\\BroadcastNotificationCreated";
const okHttp = (data = { keyName: "app.key", clientId: "stu-1", mac: "m", nonce: "n", timestamp: 1, capability: "{}" }) => {
  const calls = [];
  return { calls, get: async (path) => { calls.push(path); return { data }; } };
};

/** A fake AppState whose changes a test triggers. */
const fakeAppState = (currentState = "active") => {
  const listeners = new Set();
  return {
    currentState,
    addEventListener: (_type, fn) => { listeners.add(fn); return { remove: () => listeners.delete(fn) }; },
    set(state) { this.currentState = state; listeners.forEach((fn) => fn(state)); },
    count: () => listeners.size,
  };
};

const lastClient = () => ably.clients[ably.clients.length - 1];

test("connects as the student with a token from the API, never a key", async () => {
  const http = okHttp();
  const stop = rt.startRealtimeNotifications({ http, studentId: 42, appState: fakeAppState() });
  const { options } = lastClient();

  assert.equal(options.clientId, "42");
  assert.equal(options.key, undefined);
  assert.equal(options.echoMessages, false);
  assert.equal(options.autoConnect, true);

  const result = await new Promise((resolve) => options.authCallback({}, (error, token) => resolve({ error, token })));
  assert.deepEqual(http.calls, ["auth/ably-token"]);
  assert.equal(result.error, null);
  assert.equal(result.token.keyName, "app.key");
  stop();
});

test("a failed token request is reported to Ably with its HTTP status", async () => {
  const http = { get: async () => { const e = new Error("401"); e.response = { status: 401 }; throw e; } };
  const result = await new Promise((resolve) => rt.apiAuthCallback(http)({}, (error, token) => resolve({ error, token })));
  assert.equal(result.token, null);
  assert.ok(result.error instanceof ably.ErrorInfo);
  assert.equal(result.error.statusCode, 401);
  assert.equal(result.error.code, 40170);
});

test("listens on the student's private notification channel and hands notifications to the push service", async () => {
  const received = [];
  const stop = rt.startRealtimeNotifications({ http: okHttp(), studentId: "stu-1", appState: fakeAppState(), onReceive: (p) => received.push(p) });
  const channel = lastClient().channels.get("private:App.Models.Student.stu-1");
  assert.equal(channel.subscribeCalls, 1);

  channel.deliver({ name: EVENT, data: { id: "n-1", type: "App\\Notifications\\Student\\TuitionFeePaymentReceived", title: "Tuition payment received", body: "We received **XAF 50,000**." } });
  channel.deliver({ name: EVENT, data: JSON.stringify({ id: "n-2", title: "As a string", body: "x" }) });
  channel.deliver({ name: "student.action", data: { feature: "tuitionFeePaid" } });
  channel.deliver({ name: EVENT, data: "not json" });
  await tick();

  assert.deepEqual(received.map((p) => p.id), ["n-1", "n-2"]);
  stop();
});

test("end to end: an Ably notification shows one banner, and the FCM copy of it none", async () => {
  l.presented.length = 0;
  const stop = rt.startRealtimeNotifications({ http: okHttp(), studentId: "stu-1", appState: fakeAppState() });
  lastClient().channels.get("private:App.Models.Student.stu-1").deliver({
    name: EVENT,
    data: { id: "n-3", type: "App\\Notifications\\Student\\ExamResultsPublished", title: "First Semester Exam results are out", body: "Your results are available.", route: "/exam/exam-result/e-1", exam_id: "e-1" },
  });
  await tick();
  const fromFcm = await svc.receiveRemoteMessage({ messageId: "0:9", notification: { title: "First Semester Exam results are out", body: "Your results are available." }, data: { notification_id: "n-3" } });

  assert.equal(l.presented.length, 1);
  assert.equal(l.presented[0].source, "realtime");
  assert.equal(l.presented[0].route, "/exam/exam-result/e-1");
  assert.equal(fromFcm, false);
  stop();
});

test("a reconnection asks the app to refetch; the first connection does not", async () => {
  let resyncs = 0;
  const stop = rt.startRealtimeNotifications({ http: okHttp(), studentId: "s", appState: fakeAppState(), onResync: () => { resyncs += 1; } });
  const { connection } = lastClient();
  connection.emit("connected");
  assert.equal(resyncs, 0);
  connection.emit("disconnected");
  connection.emit("connected");
  assert.equal(resyncs, 1);
  stop();
});

test("closes the connection in the background and reconnects, re-attaching, on return", async () => {
  const appState = fakeAppState();
  const stop = rt.startRealtimeNotifications({ http: okHttp(), studentId: "s", appState });
  const client = lastClient();
  const channel = client.channels.get("private:App.Models.Student.s");

  appState.set("inactive"); // e.g. the notification centre is pulled down: keep the connection
  assert.deepEqual(client.calls, []);
  appState.set("background");
  assert.deepEqual(client.calls, ["connection.close"]);
  appState.set("active");
  assert.deepEqual(client.calls, ["connection.close", "connect"]);
  assert.equal(channel.subscribeCalls, 2);
  stop();
});

test("started in the background, it waits for the foreground to connect", async () => {
  const stop = rt.startRealtimeNotifications({ http: okHttp(), studentId: "s", appState: fakeAppState("background") });
  assert.equal(lastClient().options.autoConnect, false);
  stop();
});

test("stop closes the client, removes every listener and ignores later messages", async () => {
  const appState = fakeAppState();
  const received = [];
  const stop = rt.startRealtimeNotifications({ http: okHttp(), studentId: "s", appState, onReceive: (p) => received.push(p) });
  const client = lastClient();
  const channel = client.channels.get("private:App.Models.Student.s");

  stop();
  stop(); // twice is harmless
  channel.deliver({ name: EVENT, data: { id: "late" } });
  await tick();

  assert.equal(client.closed, true);
  assert.equal(channel.listeners.size, 0);
  assert.equal(client.connection.listenerCount(), 0);
  assert.equal(appState.count(), 0);
  assert.deepEqual(received, []);
});

test("without a signed-in student there is no connection", () => {
  const before = ably.clients.length;
  for (const studentId of [null, undefined, ""]) rt.startRealtimeNotifications({ http: okHttp(), studentId })();
  rt.startRealtimeNotifications({ studentId: "s" })();
  assert.equal(ably.clients.length, before);
});
