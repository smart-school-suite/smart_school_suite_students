import { Pressable, StyleSheet, Text, View } from "react-native";
import ActionSheet, { SheetManager } from "react-native-actions-sheet";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { InfoLine } from "../../assets/icons/InfoLine";
import { MoonFilled } from "../../assets/icons/MoonFilled";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { setThemePreference, useThemePreference } from "../../hooks/useThemePreference";
import { t } from "../../i18n/t";

export const DARK_MODE_CHOICES = [
  { key: "light", get label() {
    return t("Off");
  }, get hint() {
    return t("Always use the light look");
  } },
  { key: "dark", get label() {
    return t("On");
  }, get hint() {
    return t("Always use the dark look");
  } },
  { key: "system", get label() {
    return t("Use device setting");
  }, get hint() {
    return t("Match your phone's light or dark mode");
  } },
];

/** "Off", "On" or "Device", for the Settings row. */
export const darkModeLabel = (choice) => (choice === "dark" ? t("On") : choice === "light" ? t("Off") : t("Device"));

/**
 * Choose dark mode: off, on, or follow the device. Opened with
 * SheetManager.show("dark-mode-sheet"). The choice is saved on the device and
 * applies at once to the screens that support dark mode, and to this sheet.
 */
export default function DarkModeSheet(props) {
  return (
    <ThemeScope>
      <DarkModeSheetBody {...props} />
    </ThemeScope>
  );
}

function DarkModeSheetBody(props) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const choice = useThemePreference();

  const pick = (key) => {
    setThemePreference(key);
    SheetManager.hide(props.sheetId);
  };

  return (
    <ActionSheet id={props.sheetId} gestureEnabled indicatorStyle={styles.handle} containerStyle={styles.container}>
      <View style={[styles.content, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <View style={styles.header}>
          <View style={styles.headerIcon}>
            <MoonFilled width={22} height={22} color={c.accentIcon} />
          </View>
          <Text style={styles.title} accessibilityRole="header">{t("Dark mode")}</Text>
        </View>

        <View style={styles.options} accessibilityRole="radiogroup">
          {DARK_MODE_CHOICES.map((option, i) => {
            const selected = option.key === choice;
            return (
              <Pressable
                key={option.key}
                onPress={() => pick(option.key)}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                accessibilityLabel={`${option.label}. ${option.hint}`}
                style={({ pressed }) => [
                  styles.option,
                  i < DARK_MODE_CHOICES.length - 1 && styles.divider,
                  pressed && { backgroundColor: c.pressed },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.optionLabel}>{option.label}</Text>
                  <Text style={styles.optionHint}>{option.hint}</Text>
                </View>
                <View style={[styles.radio, selected && styles.radioOn]}>
                  {selected ? <View style={styles.radioDot} /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.note}>
          <InfoLine width={18} height={18} color={c.primaryText} />
          <Text style={styles.noteText}>{t("Dark mode is coming to the app one screen at a time. For now it applies to Home, Schedule, Exams, Resits, Courses, Notifications, Settings, My account and your fees and payments.")}</Text>
        </View>
      </View>
    </ActionSheet>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
  container: { borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: c.sheet },
  handle: { width: 44, height: 5, backgroundColor: c.border, marginTop: 10 },
  content: { paddingHorizontal: 20, paddingTop: 16, gap: 16 },
  header: { flexDirection: "row", alignItems: "center", gap: 12 },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.primarySoft,
  },
  title: { fontFamily: "Poppins_700Bold", fontSize: 20, lineHeight: 28, color: c.textPrimary },
  options: { borderRadius: 16, borderWidth: 1, borderColor: c.border, overflow: "hidden" },
  option: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 64, paddingVertical: 10, paddingHorizontal: 16 },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
  optionLabel: { fontFamily: "Poppins_600SemiBold", fontSize: 15, lineHeight: 22, color: c.textPrimary },
  optionHint: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 18, color: c.textSecondary },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: c.border,
    alignItems: "center",
    justifyContent: "center",
  },
  radioOn: { borderColor: c.primary },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: c.primary },
  note: { flexDirection: "row", gap: 10, padding: 14, borderRadius: 16, backgroundColor: c.primarySoft },
  noteText: { flex: 1, fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 20, color: c.noteText },
  });
