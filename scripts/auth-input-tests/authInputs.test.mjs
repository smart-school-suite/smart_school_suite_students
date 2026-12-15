import assert from "node:assert/strict";
import test from "node:test";
import { backspaceOtp, enterOtpText, revealDelta } from "./authInputs.mjs";

const keyboard = { keyboardTop: 500, gap: 16, minTop: 40 };

test("a field under the keyboard is scrolled up to sit just above it", () => {
  // Field bottom 600 must end at 500 - 16 = 484.
  assert.equal(revealDelta({ top: 544, bottom: 600, ...keyboard }), 116);
  // Partly covered, or closer than the gap: still lifted.
  assert.equal(revealDelta({ top: 440, bottom: 496, ...keyboard }), 12);
});

test("a visible field stays where it is", () => {
  assert.equal(revealDelta({ top: 300, bottom: 356, ...keyboard }), 0);
  assert.equal(revealDelta({ top: 40, bottom: 96, ...keyboard }), 0);
});

test("a field scrolled under the top edge is brought back down", () => {
  assert.equal(revealDelta({ top: 10, bottom: 66, ...keyboard }), -30);
});

test("typing a digit fills the box and moves on", () => {
  assert.deepEqual(enterOtpText("", "4", 0, 6), { code: "4", focus: 1 });
  assert.deepEqual(enterOtpText("12345", "6", 5, 6), { code: "123456", focus: 5 });
  // Letters are ignored in a numeric field.
  assert.deepEqual(enterOtpText("12", "a", 2, 6), { code: "12", focus: 2 });
});

test("typing over a filled box keeps only the new digit", () => {
  assert.deepEqual(enterOtpText("123", "29", 1, 6), { code: "193", focus: 2 });
});

test("a pasted or auto-filled code fills every box", () => {
  assert.deepEqual(enterOtpText("", "123456", 0, 6), { code: "123456", focus: 5 });
  // Pasted into a later box, a whole code still starts at the first box.
  assert.deepEqual(enterOtpText("98", "123456", 2, 6), { code: "123456", focus: 5 });
  // Spaces or dashes from an email are dropped.
  assert.deepEqual(enterOtpText("", "123 456", 0, 6), { code: "123456", focus: 5 });
  // A partial paste fills from the box it lands in.
  assert.deepEqual(enterOtpText("1", "234", 1, 6), { code: "1234", focus: 4 });
});

test("clearing a box empties it", () => {
  assert.deepEqual(enterOtpText("123", "", 2, 6), { code: "12", focus: 2 });
});

test("backspace in an empty box clears the previous one and moves back", () => {
  assert.deepEqual(backspaceOtp("123", 3, 6), { code: "12", focus: 2 });
  assert.deepEqual(backspaceOtp("", 0, 6), { code: "", focus: 0 });
  // A filled box is cleared by onChangeText instead, so nothing happens here.
  assert.deepEqual(backspaceOtp("123", 2, 6), { code: "123", focus: 2 });
});
