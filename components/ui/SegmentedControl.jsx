import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useThemedStyles } from "../../theme/ThemeScope";

const PAD = 4;

/**
 * iOS-style segmented control: equal segments on a soft track, with a raised
 * thumb that slides to the chosen one. `segments` is
 * [{ id, label, count? }]; a count shows as a small badge after the label.
 */
export default function SegmentedControl({ segments, value, onChange, accessibilityLabel }) {
  const styles = useThemedStyles(makeStyles);
  const [width, setWidth] = useState(0);
  const index = Math.max(0, segments.findIndex((s) => s.id === value));
  const segmentWidth = width ? (width - PAD * 2) / segments.length : 0;
  const x = useSharedValue(0);

  useEffect(() => {
    x.value = withTiming(index * segmentWidth, { duration: 220 });
  }, [index, segmentWidth, x]);

  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View
      style={styles.track}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
    >
      {segmentWidth ? <Animated.View style={[styles.thumb, { width: segmentWidth }, thumb]} /> : null}
      {segments.map((s) => {
        const selected = s.id === value;
        const hasCount = s.count !== undefined && s.count !== null;
        return (
          <Pressable
            key={s.id}
            onPress={() => onChange(s.id)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={hasCount ? `${s.label}, ${s.count}` : s.label}
            style={styles.segment}
          >
            <Text style={[styles.label, selected && styles.labelSelected]} numberOfLines={1}>
              {s.label}
            </Text>
            {hasCount ? (
              <View style={[styles.count, selected && styles.countSelected]}>
                <Text style={[styles.countText, selected && styles.countTextSelected]}>{s.count}</Text>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    track: {
      flexDirection: "row",
      padding: PAD,
      borderRadius: 14,
      backgroundColor: c.scheme === "dark" ? c.card : c.chip,
      borderWidth: c.scheme === "dark" ? 1 : 0,
      borderColor: c.border,
    },
    thumb: {
      position: "absolute",
      top: PAD,
      bottom: PAD,
      left: PAD,
      borderRadius: 10,
      backgroundColor: c.scheme === "dark" ? "#2a2a2f" : "#ffffff",
      shadowColor: "#000000",
      shadowOpacity: c.scheme === "dark" ? 0.3 : 0.08,
      shadowRadius: 4,
      shadowOffset: { width: 0, height: 1 },
      elevation: 2,
    },
    segment: {
      flex: 1,
      minHeight: 38,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      paddingHorizontal: 8,
    },
    label: { fontFamily: "Poppins_500Medium", fontSize: 14, color: c.textSecondary },
    labelSelected: { fontFamily: "Poppins_600SemiBold", color: c.textPrimary },
    count: {
      minWidth: 20,
      height: 20,
      paddingHorizontal: 6,
      borderRadius: 10,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: c.countBg,
    },
    countSelected: { backgroundColor: c.primary },
    countText: { fontFamily: "Poppins_600SemiBold", fontSize: 11, color: c.textSecondary },
    countTextSelected: { color: c.onPrimary },
  });
