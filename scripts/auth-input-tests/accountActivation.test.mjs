import assert from "node:assert/strict";
import test from "node:test";
import { activationView, inactiveInfo, isInactiveError } from "./accountActivation.mjs";

const refusal = (status, body) => ({ response: { status, data: body } });

test("only the API's 403 SUBSCRIPTION_INACTIVE is an inactive account", () => {
  assert.equal(isInactiveError(refusal(403, { meta: { error_code: "SUBSCRIPTION_INACTIVE" } })), true);
  // Login and the code step send it as the message.
  assert.equal(isInactiveError(refusal(403, { message: "SUBSCRIPTION_INACTIVE" })), true);
  assert.equal(isInactiveError(refusal(403, { meta: { error_code: "ACCOUNT_DEACTIVATED" } })), false);
  assert.equal(isInactiveError(refusal(401, { meta: { error_code: "SUBSCRIPTION_INACTIVE" } })), false);
  assert.equal(isInactiveError(new Error("offline")), false);
});

test("the fallback page uses the server's text and tells expired from never activated", () => {
  const expired = inactiveInfo(
    refusal(403, { errors: { description: "Your student account activation has expired." }, data: { subscription: { status: "expired" } } })
  );
  assert.equal(expired.status, "expired");
  assert.match(expired.title, /expired/);
  assert.equal(expired.description, "Your student account activation has expired.");

  const never = inactiveInfo(refusal(403, { message: "SUBSCRIPTION_INACTIVE" }));
  assert.equal(never.status, "not_activated");
  assert.match(never.description, /contact your school administration/);
});

test("the settings card shows days left, and warns in the last 30 days", () => {
  const base = { activated_at: "2026-09-01T08:00:00Z", expires_at: "2027-07-31T23:59:59Z", academic_year: "2026/2027" };
  const ok = activationView({ ...base, active: true, status: "active", days_left: 200 });
  assert.deepEqual([ok.tone, ok.badge, ok.headline], ["ok", "Active", "200 days left"]);
  assert.deepEqual(ok.rows.map((r) => r.label), ["Academic year", "Activated on", "Valid until"]);

  assert.equal(activationView({ ...base, active: true, days_left: 12 }).tone, "warn");
  assert.equal(activationView({ ...base, active: true, days_left: 1 }).headline, "1 day left");
  assert.equal(activationView({ ...base, active: true, days_left: 0 }).headline, "Ends today");

  const expired = activationView({ ...base, active: false, status: "expired", days_left: 0 });
  assert.deepEqual([expired.tone, expired.badge], ["danger", "Expired"]);
  assert.equal(expired.rows.at(-1).label, "Expired on");

  const never = activationView({ active: false, status: "not_activated", days_left: 0 });
  assert.equal(never.badge, "Not activated");
  assert.deepEqual(never.rows, []);
  assert.equal(activationView(null), null);
});
