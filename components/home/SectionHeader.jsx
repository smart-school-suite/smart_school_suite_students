import { Pressable, StyleSheet, Text, View } from "react-native";
import { useThemedStyles } from "../../theme/ThemeScope";

/** Title (+ optional caption) on the left, an optional action or badge on the right. */
export default function SectionHeader({ title, caption, actionLabel, onAction, right }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.row}>
      <View style={styles.titles}>
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        {caption ? <Text style={styles.caption}>{caption}</Text> : null}
      </View>
      {right}
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          hitSlop={10}
          accessibilityRole="button"
          style={({ pressed }) => [styles.action, pressed && styles.actionPressed]}
        >
          <Text style={styles.actionText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    row: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 12 },
    titles: { flexShrink: 1 },
    title: { fontFamily: "Poppins_700Bold", fontSize: 18, lineHeight: 26, color: c.textPrimary },
    caption: {
      fontFamily: "Poppins_500Medium",
      fontSize: 12,
      lineHeight: 18,
      color: c.scheme === "dark" ? c.textSecondary : c.textMuted,
    },
    action: { paddingVertical: 4, paddingHorizontal: 8, borderRadius: 999 },
    actionPressed: { backgroundColor: c.pressed },
    actionText: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.scheme === "dark" ? c.primaryText : c.primary },
  });
