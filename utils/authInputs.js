// Pure helpers for the sign-in screens (no imports, so they can be tested
// with plain Node: npm run test:auth-inputs).

/**
 * How far to scroll so a field whose window position is [top, bottom] sits
 * `gap` px above the keyboard's top edge, and not under `minTop` (the top
 * safe area). Positive scrolls the content up, negative down, 0 leaves it.
 */
export function revealDelta({ top, bottom, keyboardTop, gap, minTop }) {
  const below = bottom + gap - keyboardTop;
  if (below > 0) return Math.ceil(below);
  const above = top - minTop;
  if (above < 0) return Math.floor(above);
  return 0;
}

/**
 * The code after typing `rawText` into box `index` of a `length`-box code
 * field that held `value`. Handles one digit, a digit typed over a filled
 * box ("old+new"), and a pasted or auto-filled code spread from that box.
 * Returns { code, focus }: the new code and the box to focus next.
 */
export function enterOtpText(value, rawText, index, length, numeric = true) {
  const digits = Array.from({ length }, (_, i) => String(value ?? "")[i] ?? "");
  let chars = String(rawText ?? "").split("");
  if (numeric) chars = chars.filter((ch) => /\d/.test(ch));
  if (chars.length === 0) {
    digits[index] = "";
    return { code: compact(digits), focus: index };
  }
  if (chars.length === 2 && chars[0] === digits[index]) chars.shift();
  // A full code pasted or auto-filled into any box fills the field from the start.
  const start = chars.length >= length ? 0 : index;
  chars.slice(0, length - start).forEach((ch, offset) => {
    digits[start + offset] = ch;
  });
  const code = compact(digits);
  const firstEmpty = digits.findIndex((d) => !d);
  const next = Math.min(start + chars.length, length - 1);
  return { code, focus: firstEmpty === -1 ? length - 1 : Math.min(next, firstEmpty) };
}

/** Backspace in an empty box clears the box before it and moves there. */
export function backspaceOtp(value, index, length) {
  const digits = Array.from({ length }, (_, i) => String(value ?? "")[i] ?? "");
  if (digits[index] || index === 0) return { code: compact(digits), focus: index };
  digits[index - 1] = "";
  return { code: compact(digits), focus: index - 1 };
}

// Digits are kept left-aligned: an emptied box in the middle closes the gap
// so the code never has holes.
function compact(digits) {
  return digits.join("");
}
