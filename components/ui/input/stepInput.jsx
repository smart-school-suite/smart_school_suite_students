import {
  forwardRef,
  memo,
  useCallback,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import {
  StyleSheet,
  TextInput,
  View
} from "react-native";
import { colorPrimitives } from "../../../constants/theme";
import { utilityStyles } from "../../../styles/utility";

const INPUT_WIDTH = 35;
const INPUT_HEIGHT = 56;

const StepInput = forwardRef((props, ref) => {
  const {
    length = 5,
    value = "",
    onChange,
    disabled = false,
    secureTextEntry = false,
    keyboardType = "numeric",
  } = props;

  const inputs = useRef([]);
  const [focusedIndex, setFocusedIndex] = useState(-1);

  const digits = Array.from({ length }, (_, i) => String(value ?? "")[i] ?? "");
  const numeric = keyboardType === "numeric" || keyboardType === "number-pad";

  const focusInput = useCallback(
    (index) => {
      const input = inputs.current[index];
      input?.focus();
    },
    []
  );

  const focusNext = useCallback(
    (index) => {
      if (index < length - 1) {
        focusInput(index + 1);
      }
    },
    [length, focusInput]
  );

  const focusPrev = useCallback(
    (index) => {
      if (index > 0) {
        focusInput(index - 1);
      }
    },
    [focusInput]
  );

  const handleChange = useCallback(
    (rawText, index) => {
      const text = numeric ? String(rawText ?? "").replace(/\D/g, "") : String(rawText ?? "");
      const newDigits = [...digits];
      if (text.length > 1) {
        // Pasted or auto-filled code: spread it over the boxes.
        const chars = text.split("");
        // Typing into a filled box gives "old+new": keep only the new character.
        if (chars.length === 2 && chars[0] === digits[index]) chars.shift();
        chars.forEach((char, offset) => {
          if (index + offset < length) newDigits[index + offset] = char;
        });
        onChange?.(newDigits.join("").slice(0, length));
        focusInput(Math.min(index + chars.length, length - 1));
      } else if (text.length === 1) {
        newDigits[index] = text;
        onChange?.(newDigits.join("").slice(0, length));
        focusNext(index);
      } else {
        newDigits[index] = "";
        onChange?.(newDigits.join(""));
      }
    },
    [digits, numeric, onChange, length, focusNext, focusInput]
  );

  const handleKeyPress = useCallback(
    (e, index) => {
      if (e.nativeEvent.key === "Backspace" && !digits[index]) {
        focusPrev(index);
      }
    },
    [digits, focusPrev]
  );
  
  useImperativeHandle(ref, () => ({
    focus: () => focusInput(0),
    clear: () => onChange?.(""),
  }));

  return (
    <View style={[utilityStyles.flexRow, utilityStyles.gSm]}>
      {Array.from({ length }).map((_, index) => {
        const isFocused = focusedIndex === index;
        const hasValue = !!digits[index];

        return (
          <TextInput
            key={index}
            ref={(el) => (inputs.current[index] = el)}
            style={[
              styles.input,
              isFocused && styles.inputFocused,
              hasValue && styles.inputFilled,
            ]}
            value={digits[index]}
            onChangeText={(text) => handleChange(text, index)}
            onKeyPress={(e) => handleKeyPress(e, index)}
            onFocus={() => setFocusedIndex(index)}
            onBlur={() => setFocusedIndex(-1)}
            keyboardType={keyboardType}
            maxLength={index === 0 ? length : 2}
            textContentType="oneTimeCode"
            autoComplete={index === 0 ? "one-time-code" : "off"}
            secureTextEntry={secureTextEntry}
            editable={!disabled}
            selectTextOnFocus={true}
            accessibilityLabel={`Digit ${index + 1} of ${length}`}
          />
        );
      })}
    </View>
  );
});

StepInput.displayName = "StepInput";

export default memo(StepInput);

const styles = StyleSheet.create({
  input: {
    ...utilityStyles.text4Xl,
    ...utilityStyles.fontBold,
    ...utilityStyles.textCenter,
    height: INPUT_HEIGHT,
    width: INPUT_WIDTH,
    borderBottomWidth: 2,
    borderBottomColor: colorPrimitives.light.colorTextPrimary,
    color: colorPrimitives.light.colorTextPrimary,
    textAlign: "center",
    paddingBottom:0,
    paddingTop:0
  },
  inputFocused: {
    borderBottomColor: colorPrimitives.light.colorPrimary,
  },
  inputFilled: {
    fontWeight: "600",
  },
});