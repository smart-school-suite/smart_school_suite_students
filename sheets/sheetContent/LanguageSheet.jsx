import Languages from "lucide-react-native/icons/languages";
import { Pressable, StyleSheet, Text, View } from "react-native";
import ActionSheet, { SheetManager } from "react-native-actions-sheet";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LANGUAGE_NAMES, LANGUAGES, setLanguage, useLanguage } from "../../i18n";
import { t } from "../../i18n/t";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";

// Each language under its own name, with a line in that language, so a
// student who can't read the current one still finds theirs.
const HINTS = { en: "Use the app in English", fr: "Utiliser l’application en français" };

/** "English" or "Français", for the Settings row. */
export const languageLabel = (language) => LANGUAGE_NAMES[language] ?? LANGUAGE_NAMES.en;

/**
 * Choose the app's language: English (the default) or French. Opened with
 * SheetManager.show("language-sheet"). The choice is saved on the device and
 * the whole app switches at once.
 */
export default function LanguageSheet(props) {
  return (
    <ThemeScope>
      <LanguageSheetBody {...props} />
    </ThemeScope>
  );
}

function LanguageSheetBody(props) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const current = useLanguage();

  const pick = (language) => {
    SheetManager.hide(props.sheetId);
    // After the sheet has closed: the app re-renders in the new language.
    setTimeout(() => setLanguage(language), 250);
  };

  return (
    <ActionSheet id={props.sheetId} gestureEnabled indicatorStyle={styles.handle} containerStyle={styles.container}>
      <View style={[styles.content, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <View style={styles.header}>
          <View style={styles.headerIcon}>
            <Languages size={22} color={c.accentIcon} strokeWidth={2} />
          </View>
          <Text style={styles.title} accessibilityRole="header">
            {t("Language")}
          </Text>
        </View>

        <View style={styles.options} accessibilityRole="radiogroup">
          {LANGUAGES.map((language, i) => {
            const selected = language === current;
            return (
              <Pressable
                key={language}
                onPress={() => pick(language)}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                accessibilityLabel={`${LANGUAGE_NAMES[language]}. ${HINTS[language]}`}
                style={({ pressed }) => [
                  styles.option,
                  i < LANGUAGES.length - 1 && styles.divider,
                  pressed && { backgroundColor: c.pressed },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.optionLabel}>{LANGUAGE_NAMES[language]}</Text>
                  <Text style={styles.optionHint}>{HINTS[language]}</Text>
                </View>
                <View style={[styles.radio, selected && styles.radioOn]}>
                  {selected ? <View style={styles.radioDot} /> : null}
                </View>
              </Pressable>
            );
          })}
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
