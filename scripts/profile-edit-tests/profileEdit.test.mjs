import assert from "node:assert/strict";
import test from "node:test";
import {
  initialProfileValues,
  normalizePhone,
  profileChanges,
  profileUpdateError,
  usernameGraphemes,
  validateProfileChanges,
} from "./profileEdit.mjs";

test("profile edit rules match the API", () => {
  const original = initialProfileValues({ username: "jane.doe", phone: "+237677123456", first_name: "Jane" });
  assert.deepEqual(original, { username: "jane.doe", phone: "+237677123456" });
  assert.deepEqual(initialProfileValues(null), { username: "", phone: "" });

  // Only real changes are sent, cleaned up like the API does.
  assert.deepEqual(profileChanges(original, { username: " Jane.Doe ", phone: "+237 677-12.34 (56)" }), {});
  assert.deepEqual(profileChanges(original, { username: "Jane_2", phone: "+237677123456" }), { username: "jane_2" });
  assert.deepEqual(profileChanges({ username: "a", phone: "" }, { username: "a", phone: "6 77 12 34 56" }), { phone: "677123456" });
  assert.equal(normalizePhone(" (+237) 677.12-34 56 "), "+237677123456");

  assert.deepEqual(validateProfileChanges({ username: "ok_name.1", phone: "+237677123456" }), {});
  assert.match(validateProfileChanges({ username: "" }).username, /Enter a username/);
  assert.match(validateProfileChanges({ username: "ab" }).username, /at least 3/);
  assert.match(validateProfileChanges({ username: "a".repeat(31) }).username, /at most 30/);
  assert.match(validateProfileChanges({ username: ".dot" }).username, /Start your username/);
  assert.match(validateProfileChanges({ username: "has-dash" }).username, /letters, numbers, dots, underscores and emoji/);
  assert.match(validateProfileChanges({ phone: "" }).phone, /Enter your phone/);
  assert.match(validateProfileChanges({ phone: "12345" }).phone, /valid phone/);
  assert.match(validateProfileChanges({ phone: "+2376771234567890" }).phone, /valid phone/);
  assert.match(validateProfileChanges({ phone: "call me" }).phone, /valid phone/);

  // API errors go next to their field.
  const taken = { response: { status: 422, data: { message: "x", errors: { username: ["That username is taken. Try another."] } } } };
  assert.deepEqual(profileUpdateError(taken), { fields: { username: "That username is taken. Try another." }, message: null });
  const refused = { response: { status: 422, data: { errors: { first_name: ["Only your username and phone number can be changed here."] } } } };
  assert.deepEqual(profileUpdateError(refused), { fields: {}, message: "Only your username and phone number can be changed here." });
  assert.deepEqual(profileUpdateError({ response: { status: 500, data: {} } }), { fields: {}, message: null });
  assert.deepEqual(profileUpdateError(new Error("offline")), { fields: {}, message: null });
});

test("usernames can hold emoji, each counted once", () => {
  // Same cases as the API's StudentProfileUpdateTest.
  assert.deepEqual(usernameGraphemes("ada👩🏽‍💻🇨🇲1️⃣🏴󠁧󠁢󠁥󠁮󠁧󠁿"), ["a", "d", "a", "👩🏽‍💻", "🇨🇲", "1️⃣", "🏴󠁧󠁢󠁥󠁮󠁧󠁿"]);
  assert.equal(usernameGraphemes("😀😀😀😀").length, 4);
  assert.equal(usernameGraphemes("🇨🇲🇨🇲🇨").length, 3);

  assert.deepEqual(profileChanges({ username: "jane", phone: "" }, { username: " Ada👩🏽‍💻🇨🇲1️⃣ ", phone: "" }), { username: "ada👩🏽‍💻🇨🇲1️⃣" });
  for (const ok of ["ada👩🏽‍💻🇨🇲1️⃣", "🔥🔥🔥", "jane❤️", "ab" + "👨‍👩‍👧‍👦".repeat(20), "😀".repeat(30)]) {
    assert.deepEqual(validateProfileChanges({ username: ok }), {}, ok);
  }
  assert.match(validateProfileChanges({ username: "🔥🔥" }).username, /at least 3/);
  assert.match(validateProfileChanges({ username: "😀".repeat(31) }).username, /at most 30/);
  assert.match(validateProfileChanges({ username: "👨‍👩‍👧‍👦".repeat(25) }).username, /at most 30/);
  assert.match(validateProfileChanges({ username: "_😀😀" }).username, /Start your username/);
  for (const bad of ["josé", "josé", "a+b©", "ab 😀", "ab​c"]) {
    assert.match(validateProfileChanges({ username: bad }).username, /letters, numbers, dots, underscores and emoji/, bad);
  }
});

test("the username is shown as a handle, in a greeting that follows the time of day", async () => {
  const { greeting, usernameHandle } = await import("./profileEdit.mjs");
  assert.equal(usernameHandle("jane.doe"), "@jane.doe");
  assert.equal(usernameHandle(" @sun🌻 "), "@sun🌻");
  assert.equal(usernameHandle(null), "");
  assert.equal(usernameHandle("   "), "");
  const at = (h) => new Date(2026, 11, 15, h, 30);
  assert.equal(greeting(at(8), "jane"), "Good morning, @jane");
  assert.equal(greeting(at(13), "jane"), "Good afternoon, @jane");
  assert.equal(greeting(at(19), "jane"), "Good evening, @jane");
  assert.equal(greeting(at(2), ""), "Good evening");
});
