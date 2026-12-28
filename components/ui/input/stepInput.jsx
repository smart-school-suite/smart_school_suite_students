import {
  forwardRef,
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { Platform, StyleSheet, TextInput, View } from "react-native";
import { useColors, useThemedStyles } from "../../../theme/ThemeScope";
import { backspaceOtp, enterOtpText } from "../../../utils/authInputs";
import { utilityStyles } from "../../../styles/utility";
import { useRevealOnFocus } from "./keyboardReveal";
import { t } from "../../../i18n/t";

const BOX_HEIGHT = 56;
const BOX_MAX_WIDTH = 52;

// One box per digit. Typing moves to the next box, backspace in an empty box
// clears the one before it, and a pasted or auto-filled code (SMS / email
// suggestion) fills every box. Focus always lands on the first empty box, so
// the code can't get holes.
const StepInput = forwardRef((props, ref) => {
  const {
    length = 6,
    value = "",
    onChange,
    disabled = false,
    error = false,
    autoFocus = false,
    secureTextEntry = false,
    keyboardType = "number-pad",
  } = props;

  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const reveal = useRevealOnFocus();
  const inputs = useRef([]);
  const [focusedIndex, setFocusedIndex] = useState(-1);

  const code = String(value ?? "");
  const digits = Array.from({ length }, (_, i) => code[i] ?? "");
  const numeric = keyboardType === "numeric" || keyboardType === "number-pad";
  // The newest code, updated as soon as it changes: focus moves to the next
  // box before the parent re-renders with the new value.
  const latest = useRef(code);
  useEffect(() => {
    latest.current = code;
  }, [code]);
  const firstEmptyOf = (current) => Math.min(current.length, length - 1);

  const focusInput = useCallback((index) => {
    inputs.current[index]?.focus();
  }, []);

  useEffect(() => {
    if (!autoFocus || disabled) return undefined;
    // After the screen's enter animation, or the keyboard can open mid-slide.
    const timer = setTimeout(() => focusInput(firstEmptyOf(latest.current)), 350);
    return () => clearTimeout(timer);
    // Only on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChange = useCallback(
    (text, index) => {
      const next = enterOtpText(latest.current, text, index, length, numeric);
      latest.current = next.code;
      onChange?.(next.code);
      if (next.focus !== index) focusInput(next.focus);
    },
    [length, numeric, onChange, focusInput]
  );

  const handleKeyPress = useCallback(
    (e, index) => {
      if (e.nativeEvent.key !== "Backspace" || latest.current[index]) return;
      const next = backspaceOtp(latest.current, index, length);
      if (next.code !== latest.current) {
        latest.current = next.code;
        onChange?.(next.code);
      }
      if (next.focus !== index) focusInput(next.focus);
    },
    [length, onChange, focusInput]
  );

  const handleFocus = useCallback(
    (index) => {
      setFocusedIndex(index);
      reveal();
      // Tapping a box after the first empty one types into the first empty
      // one. Checked a tick later: when typing moves focus forward, React can
      // re-render in between with the code from before the digit.
      setTimeout(() => {
        const firstEmpty = firstEmptyOf(latest.current);
        if (index > firstEmpty) focusInput(firstEmpty);
      }, 0);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [length, focusInput, reveal]
  );

  useImperativeHandle(ref, () => ({
    focus: () => focusInput(firstEmptyOf(latest.current)),
    clear: () => {
      latest.current = "";
      onChange?.("");
      focusInput(0);
    },
  }));

  return (
    <View style={styles.row} accessibilityRole="none">
      {digits.map((digit, index) => {
        const isFocused = focusedIndex === index;
        return (
          <TextInput
            key={index}
            ref={(el) => (inputs.current[index] = el)}
            style={[
              styles.box,
              digit ? styles.boxFilled : null,
              isFocused ? styles.boxFocused : null,
              error ? styles.boxError : null,
              disabled ? styles.boxDisabled : null,
            ]}
            value={digit}
            onChangeText={(text) => handleChange(text, index)}
            onKeyPress={(e) => handleKeyPress(e, index)}
            onFocus={() => handleFocus(index)}
            onBlur={() => setFocusedIndex((current) => (current === index ? -1 : current))}
            keyboardType={keyboardType}
            inputMode={numeric ? "numeric" : "text"}
            // Long enough for a pasted code in any box.
            maxLength={length}
            textContentType="oneTimeCode"
            autoComplete={index === 0 ? (Platform.OS === "android" ? "sms-otp" : "one-time-code") : "off"}
            importantForAutofill={index === 0 ? "yes" : "no"}
            secureTextEntry={secureTextEntry}
            editable={!disabled}
            selectTextOnFocus
            caretHidden
            selectionColor={c.primary}
            cursorColor={c.primary}
            accessibilityLabel={t("Digit {0} of {1}", [index + 1, length])}
          />
        );
      })}
    </View>
  );
});

StepInput.displayName = "StepInput";

export default memo(StepInput);

const makeStyles = (c) =>
  StyleSheet.create({
    row: {
      flexDirection: "row",
      justifyContent: "center",
      gap: 8,
      width: "100%",
    },
    box: {
      ...utilityStyles.fontBold,
      flex: 1,
      maxWidth: BOX_MAX_WIDTH,
      height: BOX_HEIGHT,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
      color: c.textPrimary,
      fontSize: 24,
      textAlign: "center",
      paddingVertical: 0,
      paddingHorizontal: 0,
    },
    boxFilled: {
      borderColor: c.primaryBorder,
      backgroundColor: c.primarySoft,
    },
    boxFocused: {
      borderColor: c.primary,
      borderWidth: 2,
    },
    boxError: {
      borderColor: c.danger,
      backgroundColor: c.dangerSoft,
    },
    boxDisabled: {
      opacity: 0.6,
    },
  });
