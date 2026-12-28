import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Chevron } from "../../assets/icons/Chevron";
import { utilityStyles } from "../../styles/utility";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { useStatusBarFor } from "../../theme/useStatusBarFor";
import { revealDelta } from "../../utils/authInputs";
import { KeyboardRevealContext } from "../ui/input/keyboardReveal";
import { t } from "../../i18n/t";

// Space kept between the focused field and the top of the keyboard.
const KEYBOARD_GAP = 16;

// Screen shell for the sign-in flow: safe area, the theme's colours, and a
// scroll view that moves the focused field to sit just above the keyboard
// (and back when it closes). The content gets extra bottom padding while the
// keyboard is open so the last field can always be scrolled above it.
export function AuthScreen({ children, contentStyle }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  useStatusBarFor(c);

  const scrollRef = useRef(null);
  const scrollY = useRef(0);
  const keyboardTop = useRef(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const reveal = useCallback(() => {
    // Measure after the layout (and the keyboard padding) has settled.
    requestAnimationFrame(() => {
      const input = TextInput.State.currentlyFocusedInput?.();
      const top = keyboardTop.current;
      if (!input || top == null || !scrollRef.current) return;
      input.measureInWindow((_x, y, _w, h) => {
        const delta = revealDelta({
          top: y,
          bottom: y + h,
          keyboardTop: top,
          gap: KEYBOARD_GAP,
          minTop: insets.top + 8,
        });
        if (delta !== 0) {
          scrollRef.current?.scrollTo({ y: Math.max(0, scrollY.current + delta), animated: true });
        }
      });
    });
  }, [insets.top]);

  useEffect(() => {
    // iOS reports the keyboard before it moves; Android only once it's open.
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const onShow = (e) => {
      keyboardTop.current = e.endCoordinates.screenY;
      setKeyboardHeight(e.endCoordinates.height);
      // Wait a frame for the padding below to be laid out, then scroll.
      setTimeout(reveal, Platform.OS === "ios" ? 0 : 50);
    };
    const onHide = () => {
      keyboardTop.current = null;
      setKeyboardHeight(0);
    };
    const subs = [Keyboard.addListener(showEvent, onShow), Keyboard.addListener(hideEvent, onHide)];
    return () => subs.forEach((sub) => sub.remove());
  }, [reveal]);

  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right"]}>
      <KeyboardRevealContext.Provider value={reveal}>
        <ScrollView
          ref={scrollRef}
          style={styles.screen}
          contentContainerStyle={[
            { flexGrow: 1, paddingBottom: 24 + insets.bottom + keyboardHeight },
            contentStyle,
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
          showsVerticalScrollIndicator={false}
          onScroll={(e) => {
            scrollY.current = e.nativeEvent.contentOffset.y;
          }}
          scrollEventThrottle={16}
        >
          {children}
        </ScrollView>
      </KeyboardRevealContext.Provider>
    </SafeAreaView>
  );
}

export function AuthHeader({ title, onBack }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.header}>
      <Pressable onPress={onBack} hitSlop={12} accessibilityRole="button" accessibilityLabel={t("Go back")}>
        <Chevron width={24} height={24} color={c.textPrimary} />
      </Pressable>
      <Text style={styles.headerTitle} accessibilityRole="header">
        {title}
      </Text>
      <View style={{ width: 24 }} />
    </View>
  );
}

export function FormError({ message }) {
  const styles = useThemedStyles(makeStyles);
  if (!message) return null;
  return (
    <View accessibilityLiveRegion="polite" style={styles.error}>
      <Text style={styles.errorText}>{message}</Text>
    </View>
  );
}

export function FormNotice({ message }) {
  const styles = useThemedStyles(makeStyles);
  if (!message) return null;
  return (
    <View accessibilityLiveRegion="polite" style={styles.notice}>
      <Text style={styles.noticeText}>{message}</Text>
    </View>
  );
}

export function PrimaryButton({ title, onPress, loading = false, disabled = false }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const isDisabled = loading || disabled;
  return (
    <TouchableOpacity
      style={[styles.button, { opacity: isDisabled ? 0.6 : 1 }]}
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
    >
      <View style={styles.buttonInner}>
        {loading ? <ActivityIndicator size="small" color={c.onPrimary} /> : null}
        <Text style={styles.buttonText}>{title}</Text>
      </View>
    </TouchableOpacity>
  );
}

/** Text styles shared by the sign-in screens. */
export function useAuthTextStyles() {
  return useThemedStyles(makeTextStyles);
}

const makeTextStyles = (c) =>
  StyleSheet.create({
    title: { ...utilityStyles.fontBold, ...utilityStyles.text4Xl, color: c.textPrimary, margin: 0 },
    subtitle: { ...utilityStyles.fontMedium, ...utilityStyles.textMd, color: c.textSecondary, margin: 0 },
    body: { ...utilityStyles.fontRegular, color: c.textSecondary },
    label: { ...utilityStyles.fontMedium, color: c.textPrimary },
    hint: { ...utilityStyles.fontRegular, ...utilityStyles.textXs, color: c.textMuted },
    muted: { ...utilityStyles.fontRegular, ...utilityStyles.textSm, color: c.textSecondary },
    link: { ...utilityStyles.fontSemiBold, ...utilityStyles.textSm, color: c.primaryText },
  });

const makeStyles = (c) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      width: "100%",
    },
    headerTitle: { ...utilityStyles.textXl, ...utilityStyles.fontBold, color: c.textPrimary },
    error: {
      backgroundColor: c.dangerSoft,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderWidth: 0.5,
      borderColor: c.dangerBorder,
    },
    errorText: { ...utilityStyles.fontMedium, ...utilityStyles.textSm, color: c.dangerStrong },
    notice: {
      backgroundColor: c.successSoft,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderWidth: 0.5,
      borderColor: c.successBorder,
    },
    noticeText: { ...utilityStyles.fontMedium, ...utilityStyles.textSm, color: c.successText },
    button: {
      backgroundColor: c.primary,
      width: "100%",
      borderRadius: 999,
      height: 58,
      paddingHorizontal: 20,
      justifyContent: "center",
    },
    buttonInner: { flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center" },
    buttonText: { ...utilityStyles.textSm, ...utilityStyles.fontSemiBold, color: c.onPrimary },
  });
