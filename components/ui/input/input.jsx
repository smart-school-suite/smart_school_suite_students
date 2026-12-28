import {
  forwardRef,
  memo,
  useCallback,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import {
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";

import { useColors, useThemedStyles } from "../../../theme/ThemeScope";
import { utilityStyles } from "../../../styles/utility";
import { INPUT_TYPES } from "./inputConfig";
import { useRevealOnFocus } from "./keyboardReveal";
import { t } from "../../../i18n/t";

// Text field used by the sign-in screens. Colours come from the theme (light
// outside a <ThemeScope>), and on focus it asks the screen to scroll it just
// above the keyboard.
const Input = forwardRef(function Input(
  {
    type = "text",
    value = "",
    onChangeText,
    placeholder,
    disabled = false,
    error = false,
    leftIcon = null,
    rightIcon = null,
    showClear = true,
    returnKeyType = "next",
    onSubmitEditing,
    onFocus,
    onBlur,
    style = {},
    containerStyle = {},
  },
  ref
) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const reveal = useRevealOnFocus();
  const base = INPUT_TYPES[type] || INPUT_TYPES.text;
  const finalPlaceholder = placeholder ?? base.placeholder;
  const inputRef = useRef(null);
  const [focused, setFocused] = useState(false);
  useImperativeHandle(ref, () => ({
    focus: () => inputRef.current?.focus(),
    clear: () => onChangeText?.(""),
    setValue: (text) => onChangeText?.(text),
  }));
  const handleFocus = useCallback((e) => {
    setFocused(true);
    reveal();
    onFocus?.(e);
  }, [onFocus, reveal]);

  const handleBlur = useCallback((e) => {
    setFocused(false);
    onBlur?.(e);
  }, [onBlur]);

  const handleClear = useCallback(() => {
    onChangeText?.("");
    inputRef.current?.focus();
  }, [onChangeText]);

  const hasValue = !!value;
  const showClearButton =
    showClear && hasValue && !rightIcon && !disabled && type !== "password";

  return (
    <View
      style={[
        styles.container,
        focused && styles.containerFocused,
        error && styles.containerError,
        disabled && styles.containerDisabled,
        containerStyle,
      ]}
    >
      {leftIcon && <View style={styles.iconLeft}>{leftIcon}</View>}

      <TextInput
        ref={inputRef}
        style={[
          utilityStyles.pMd,
          utilityStyles.textMd,
          styles.inputBase,
          error && styles.inputError,
          leftIcon && styles.inputWithLeftIcon,
          (rightIcon || showClearButton) && styles.inputWithRightIcon,
          style,]}
        value={value}
        onChangeText={onChangeText}
        placeholder={finalPlaceholder}
        placeholderTextColor={c.placeholder}
        selectionColor={c.primary}
        cursorColor={c.primary}
        keyboardAppearance={c.scheme}
        keyboardType={base.keyboardType}
        textContentType={base.textContentType}
        autoComplete={base.autoComplete}
        autoCapitalize={base.autoCapitalize}
        autoCorrect={base.autoCorrect}
        secureTextEntry={base.secureTextEntry ?? false}
        returnKeyType={returnKeyType}
        editable={!disabled}
        selectTextOnFocus={Platform.OS === "ios"}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onSubmitEditing={onSubmitEditing}
        accessibilityLabel={finalPlaceholder}
      />
      {showClearButton && (
        <TouchableOpacity
          style={styles.clearButton}
          onPress={handleClear}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityRole="button"
          accessibilityLabel={t("Clear")}
        >
          <Text style={styles.clearIcon}>×</Text>
        </TouchableOpacity>
      )}

      {rightIcon && <View style={styles.iconRight}>{rightIcon}</View>}
    </View>
  );
});

export default memo(Input);


const makeStyles = (c) =>
  StyleSheet.create({
    container: {
      flexDirection: "row",
      alignItems: "center",
      height: 56,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
      ...utilityStyles.roundedLg,
    },
    containerFocused: {
      borderColor: c.primary,
      borderWidth: 1.5,
    },
    containerError: {
      borderColor: c.danger,
    },
    containerDisabled: {
      opacity: 0.6,
    },

    inputBase: {
      flex: 1,
      height: "100%",
      color: c.textPrimary,
      backgroundColor: "transparent",
    },
    inputError: {
      color: c.dangerStrong,
    },

    inputWithLeftIcon: { paddingLeft: 8 },
    inputWithRightIcon: { paddingRight: 8 },

    iconLeft: { marginLeft: 12, marginRight: 8 },
    iconRight: { marginRight: 12, marginLeft: 8 },

    clearButton: {
      paddingHorizontal: 8,
      justifyContent: "center",
    },
    clearIcon: {
      fontSize: 20,
      color: c.textMuted,
      lineHeight: 22,
    },
  });
