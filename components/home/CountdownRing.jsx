import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";

/**
 * A circular countdown: the ring shows how much time is left (`remaining`,
 * 0..1) and the label in the middle says it ("45m", "1h20").
 */
export default function CountdownRing({ remaining, label, color, trackColor, size = 52, stroke = 5 }) {
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const fraction = Math.min(1, Math.max(0, remaining));

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={trackColor} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={circumference * (1 - fraction)}
          // Start at 12 o'clock and run clockwise.
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.center]}>
        <Text style={[styles.label, { color, fontSize: label.length > 3 ? 11 : 13 }]}>{label}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: "center", justifyContent: "center" },
  label: { fontFamily: "Poppins_700Bold", letterSpacing: -0.2 },
});
