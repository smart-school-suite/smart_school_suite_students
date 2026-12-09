import { StyleSheet, Text, View } from "react-native";
import LiveDot from "./LiveDot";

/** Small rounded status label. `live` adds a pulsing dot. */
export default function Pill({ label, color, backgroundColor, icon, live = false, style }) {
  return (
    <View style={[styles.pill, { backgroundColor }, style]}>
      {live ? <LiveDot color={color} /> : icon}
      <Text style={[styles.text, { color }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 999,
    alignSelf: "flex-start",
  },
  text: { fontFamily: "Poppins_600SemiBold", fontSize: 12, lineHeight: 16 },
});
