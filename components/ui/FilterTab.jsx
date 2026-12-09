import { Pressable, StyleSheet, Text, View } from "react-native";
import { colorPrimitives } from "../../constants/theme";

const c = colorPrimitives;

/**
 * Pill-shaped filter tab: primary with white text when selected, a bordered
 * ghost otherwise. `renderIcon(color, selected)` adds a leading icon and
 * `count` a trailing badge.
 */
export default function FilterTab({ label, count, selected, onPress, renderIcon }) {
  const fg = selected ? "#ffffff" : c.light.colorTextSecondary;
  const hasCount = count !== undefined && count !== null;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      accessibilityLabel={hasCount ? `${label}, ${count}` : label}
      style={({ pressed }) => [
        styles.tab,
        !hasCount && styles.tabNoCount,
        selected ? styles.selected : styles.ghost,
        pressed && !selected && styles.ghostPressed,
      ]}
    >
      {renderIcon ? renderIcon(fg, selected) : null}
      <Text style={[styles.text, { color: fg }]} numberOfLines={1}>
        {label}
      </Text>
      {hasCount ? (
        <View style={[styles.count, selected ? styles.countSelected : styles.countGhost]}>
          <Text style={[styles.countText, { color: fg }]}>{count}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tab: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 40,
    paddingLeft: 14,
    paddingRight: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  tabNoCount: { paddingRight: 14 },
  selected: { backgroundColor: c.light.colorPrimary, borderColor: c.light.colorPrimary },
  ghost: { backgroundColor: "transparent", borderColor: c.light.colorBorder },
  ghostPressed: { backgroundColor: c.primary[50] },
  text: { fontFamily: "Poppins_600SemiBold", fontSize: 14 },
  count: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  countSelected: { backgroundColor: "rgba(255,255,255,0.25)" },
  countGhost: { backgroundColor: "#e8eef2" },
  countText: { fontFamily: "Poppins_600SemiBold", fontSize: 11 },
});
