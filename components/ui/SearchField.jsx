import { Platform, Pressable, StyleSheet, TextInput, View } from "react-native";
import { CancelFilled } from "../../assets/icons/CancelFilled";
import { SearchLine } from "../../assets/icons/SearchLine";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { t } from "../../i18n/t";

/** A rounded search box with a magnifier, and a clear button once something is typed. */
export default function SearchField({ value, onChangeText, placeholder = t("Search"), accessibilityLabel }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.field}>
      <View style={styles.icon}>
        <SearchLine width={20} height={20} color={c.textMuted} />
      </View>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={c.textMuted}
        accessibilityLabel={accessibilityLabel ?? placeholder}
        returnKeyType="search"
        autoCorrect={false}
        autoCapitalize="none"
        clearButtonMode="never"
        style={styles.input}
        selectionColor={c.primary}
      />
      {value ? (
        <Pressable
          onPress={() => onChangeText("")}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={t("Clear search")}
          style={styles.icon}
        >
          <CancelFilled width={20} height={20} color={c.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    field: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      height: 48,
      paddingHorizontal: 14,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
    },
    // The icons keep their size; the input takes what is left.
    icon: { flexShrink: 0, width: 20, height: 20 },
    input: {
      flex: 1,
      minWidth: 0,
      height: "100%",
      fontFamily: "Poppins_400Regular",
      fontSize: 15,
      color: c.textPrimary,
      // The web input draws its own focus ring; the box's border is enough.
      ...(Platform.OS === "web" ? { outlineStyle: "none" } : null),
    },
  });
