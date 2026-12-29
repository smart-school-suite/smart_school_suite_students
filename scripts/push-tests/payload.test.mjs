import test from "node:test";
import assert from "node:assert/strict";
import { fromRemoteMessage, fromRealtimePayload, fromTappedData, routeForNotification, sanitizeRoute, splitRoute, toLocalData, notificationKey, DEFAULT_ROUTE } from "./payload.mjs";
import { createDeduper } from "./dedupe.mjs";

const UUID = "9b2f0a4e-1111-4c3d-9e0f-123456789abc";

test("FCM and Ably copies of one Laravel notification share a key", () => {
  const fcm = fromRemoteMessage({ messageId: "0:1700", notification: { title: "Exam Timetable Available", body: "Good luck" }, data: { notification_id: UUID, type: "exam_timetable_published", exam_id: "exam-7" } });
  const ably = fromRealtimePayload({ id: UUID, type: "App\\Notifications\\Exam\\Student\\StudentExamTimetableAvialableNotification", title: "Exam Timetable Available", body: "Good luck" });
  assert.equal(fcm.key, `n:${UUID}`);
  assert.equal(ably.key, fcm.key);
  assert.equal(fcm.route, "/exam/exam-timetable/exam-7");
  assert.equal(ably.route, "/Exam"); // class name routes too, without an exam id
  assert.equal(ably.data.laravel_type.endsWith("StudentExamTimetableAvialableNotification"), true);
  assert.equal(fcm.displayable, true);
});

test("keys fall back to the FCM message id, then the text", () => {
  assert.equal(fromRemoteMessage({ messageId: "m-1", data: { title: "Hi" } }).key, "m:m-1");
  assert.equal(notificationKey({ title: " Fee Due ", body: "Pay" }), "c:fee due|pay");
});

test("data-only and silent messages", () => {
  const dataOnly = fromRemoteMessage({ data: { title: "Fees", body: "Pay by Friday", type: "additional_fee_reminder" } });
  assert.equal(dataOnly.displayable, true);
  assert.equal(dataOnly.title, "Fees");
  assert.equal(dataOnly.route, "/setting/finances/AdditionalFee");
  assert.equal(fromRemoteMessage({ data: { type: "sync" } }).displayable, false);
  assert.equal(fromRemoteMessage({ data: { title: "x", silent: "true" } }).displayable, false);
});

test("routes by type, Laravel's existing types", () => {
  const r = (data) => routeForNotification(data);
  assert.equal(r({ type: "exam_results_available", exam_id: "e1" }), "/exam/exam-result/e1");
  assert.equal(r({ type: "exam_results_available" }), "/Exam");
  assert.equal(r({ type: "exam_resit_results_available" }), "/Resit");
  assert.equal(r({ type: "resit_payment_successful" }), "/Resit");
  assert.equal(r({ type: "timetable_available" }), "/Schedule");
  assert.equal(r({ type: "new_semester_available" }), "/Schedule");
  assert.equal(r({ type: "fee_schedule_available" }), "/setting/finances/TuitionFeeStructure");
  assert.equal(r({ type: "fee" }), "/setting/finances/TuitionFeeStructure");
  assert.equal(r({ type: "registration_fee_paid" }), "/setting/finances/RegistrationFee");
  assert.equal(r({ type: "tuition_fee_paid" }), "/setting/finances/Transaction");
  assert.equal(r({ type: "election_voting_open" }), "/election/ElectionVoting");
  assert.equal(r({ type: "election_winner" }), "/setting/election/ElectionResult");
  assert.equal(r({ type: "candidacy_approved" }), "/setting/election/Application");
  assert.equal(r({ type: "announcement" }), DEFAULT_ROUTE);
  // An event invitation opens the event; without an id, the notifications list.
  assert.equal(r({ type: "school_events", event_id: "ev-1" }), "/event/ev-1");
  assert.equal(r({ type: "school_events" }), DEFAULT_ROUTE);
  assert.equal(r({ type: "school_events", event_id: "../../x" }), DEFAULT_ROUTE);
  assert.equal(r({ type: "scheduled_announcement" }), DEFAULT_ROUTE);
  assert.equal(r({ type: "scheduled_announcement_reminder" }), DEFAULT_ROUTE);
  assert.equal(r({ laravel_type: "App\\Notifications\\ScheduledSchoolEventReminderNotification" }), DEFAULT_ROUTE);
  assert.equal(r({ laravel_type: "App\\Notifications\\TimetableAvailable" }), "/Schedule");
  assert.equal(r({}), DEFAULT_ROUTE);
});

test("a notification with its item's id opens that item", () => {
  const r = (data) => routeForNotification(data);
  // Opens the announcement's sheet over the notifications list.
  assert.equal(r({ type: "announcement", announcement_id: "an-1" }), "/notification/Notification?announcementId=an-1");
  // The id wins over the sender's route, which only names the screen.
  assert.equal(r({ type: "resit_timetable_published", resit_exam_id: "rx-1", route: "/Resit" }), "/exam/resit-timetable/rx-1");
  assert.equal(r({ type: "resit_fee_payment_received", student_resit_id: "sr-1", transaction_reference: "T1", route: "/Resit" }), "/Resit?resitId=sr-1");
  assert.equal(
    r({ type: "tuition_fee_payment_received", tuition_id: "tu-1", transaction_reference: "TXN-42", route: "/setting/finances/Transaction" }),
    "/setting/finances/Transaction?reference=TXN-42",
  );
  assert.equal(r({ type: "additional_fee_payment_received", additional_fee_id: "f-1", transaction_reference: "T-9" }), "/setting/finances/Transaction?reference=T-9");
  assert.equal(r({ type: "additional_fee_charged", additional_fee_id: "f-1", route: "/setting/finances/AdditionalFee" }), "/setting/finances/AdditionalFee?feeId=f-1");
  assert.equal(r({ type: "election_results_published", election_id: "el-1" }), "/setting/election/ElectionResult?electionId=el-1");
  assert.equal(r({ type: "election_winner", election_id: "el-1" }), "/setting/election/ElectionResult?electionId=el-1");
  assert.equal(r({ type: "election_voting_open", election_id: "el-1" }), "/election/ElectionVoting?electionId=el-1");
  assert.equal(r({ type: "election_application_open", election_id: "el-1" }), "/election/ElectionRole?electionId=el-1");
  assert.equal(r({ type: "subscription_renewal_reminder" }), "/setting");
  // Without the id (or with a bad one) the screen itself.
  assert.equal(r({ type: "tuition_fee_payment_received", route: "/setting/finances/Transaction" }), "/setting/finances/Transaction");
  assert.equal(r({ type: "announcement", announcement_id: "../x" }), DEFAULT_ROUTE);
  assert.equal(r({ type: "candidacy_approved", election_id: "el-1" }), "/setting/election/Application");
});

test("a route splits into the screen and its params", () => {
  assert.deepEqual(splitRoute("/setting/finances/Transaction?reference=TXN-42"), { pathname: "/setting/finances/Transaction", params: { reference: "TXN-42" } });
  assert.deepEqual(splitRoute("/Schedule"), { pathname: "/Schedule", params: {} });
});

test("explicit routes are allow-listed", () => {
  assert.equal(routeForNotification({ route: "/exam/exam-standings/e9", type: "announcement" }), "/exam/exam-standings/e9");
  assert.equal(routeForNotification({ route: "/event/ev-2", type: "announcement" }), "/event/ev-2");
  assert.equal(sanitizeRoute("sssstudent://setting/finances/Transaction"), "/setting/finances/Transaction");
  assert.equal(sanitizeRoute("/setting"), "/setting");
  for (const bad of ["https://evil.example", "//evil.example", "/(auth)/Login", "/exam/../(auth)/Login", "/exam/", "javascript:alert(1)", "/Examples", "/Home extra"]) {
    assert.equal(sanitizeRoute(bad), null, bad);
  }
  assert.equal(routeForNotification({ route: "https://evil.example", type: "timetable_available" }), "/Schedule");
  assert.equal(routeForNotification({ type: "exam_results_available", exam_id: "../x" }), "/Exam");
});

test("a tapped local copy keeps the original key and route", () => {
  const n = fromRemoteMessage({ messageId: "m-5", notification: { title: "T" }, data: { notification_id: UUID, type: "timetable_available" } });
  const tapped = fromTappedData(toLocalData(n), { title: "T" });
  assert.equal(tapped.key, n.key);
  assert.equal(tapped.route, "/Schedule");
  // iOS remote tap seen by expo-notifications: APNs userInfo carries gcm.message_id
  const remote = fromTappedData({ "gcm.message_id": "m-9", type: "fee" }, { title: "Fee", messageId: "m-9" });
  assert.equal(remote.key, fromRemoteMessage({ messageId: "m-9", data: { type: "fee" } }).key);
});

function memoryStorage() {
  const m = new Map();
  return { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => void m.set(k, v), m };
}

test("deduper shows a notification once, across sources and restarts", async () => {
  const storage = memoryStorage();
  let t = 1_000_000;
  const d = createDeduper({ storage, now: () => t });
  assert.equal(await d.claim("n:a"), true);
  assert.equal(await d.claim("n:a"), false);
  d._reload(); // a new JS context (e.g. Android headless background task) reads storage
  assert.equal(await d.claim("n:a"), false);
  t += 49 * 3600 * 1000; // past the 48h ttl
  assert.equal(await d.claim("n:a"), true);
});

test("text-only keys expire after minutes", async () => {
  let t = 0;
  const d = createDeduper({ now: () => t });
  assert.equal(await d.claim("c:fee due|pay"), true);
  t += 60 * 1000;
  assert.equal(await d.claim("c:fee due|pay"), false);
  t += 2 * 60 * 1000;
  assert.equal(await d.claim("c:fee due|pay"), true);
});

test("deduper is bounded and clearable", async () => {
  let t = 0;
  const storage = memoryStorage();
  const d = createDeduper({ storage, max: 5, now: () => ++t });
  for (let i = 0; i < 10; i += 1) await d.claim(`n:${i}`);
  assert.equal(JSON.parse(storage.m.get("push.seenNotifications")).length, 5);
  assert.equal(await d.claim("n:9"), false);
  assert.equal(await d.claim("n:0"), true); // evicted, oldest first
  await d.clear();
  assert.equal(await d.claim("n:9"), true);
});

test("concurrent claims of one key: exactly one wins", async () => {
  const d = createDeduper({ storage: memoryStorage() });
  const results = await Promise.all([d.claim("n:x"), d.claim("n:x"), d.claim("n:x")]);
  assert.equal(results.filter(Boolean).length, 1);
});
