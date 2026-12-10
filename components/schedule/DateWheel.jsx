import * as Haptics from "expo-haptics";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  interpolateColor,
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";
import { colorPrimitives } from "../../constants/theme";
import { compareDay } from "../../utils/schedule";

const c = colorPrimitives;

// Every day sits on a slot this wide; the wheel snaps to slots.
const ITEM = 58;
const CARD_W = 50;
const CARD_H = 74;
// The days ride on a circle of this radius, so the edges dip and tilt away.
const RADIUS = 420;
// Room under the centre card for the arc to drop into at the edges.
const HEIGHT = CARD_H + 56;
// Text in the wheel may grow with the system font size, but only so far.
const MAX_SCALE = 1.25;

const addDays = (date, n) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + n);
  return d;
};

/** How far below the top of the circle a point `x` from its centre sits. */
const arcDrop = (x) => {
  "worklet";
  const clamped = Math.min(Math.abs(x), RADIUS * 0.95);
  return RADIUS - Math.sqrt(RADIUS * RADIUS - clamped * clamped);
};

/** The curve the days ride on, drawn behind them. */
function Track({ width }) {
  if (!width) return null;
  const half = width / 2;
  const points = [];
  for (let x = -half; x <= half; x += 8) points.push(`${(half + x).toFixed(1)},${(CARD_H / 2 + 6 + arcDrop(x)).toFixed(1)}`);
  return (
    <Svg width={width} height={HEIGHT} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Path d={`M${points.join(" L")}`} stroke={c.primary[100]} strokeWidth={2} strokeDasharray="2 6" strokeLinecap="round" fill="none" />
    </Svg>
  );
}

const Day = memo(function Day({ date, index, scrollX, isToday, busy, onPress }) {
  const weekday = date.toLocaleDateString("en-GB", { weekday: "short" });

  const cardStyle = useAnimatedStyle(() => {
    const offset = index * ITEM - scrollX.value;
    const distance = offset / ITEM;
    const angle = Math.asin(Math.max(-0.95, Math.min(0.95, offset / RADIUS)));
    return {
      opacity: interpolate(Math.abs(distance), [0, 3, 6], [1, 0.75, 0.25], Extrapolation.CLAMP),
      transform: [
        { translateY: arcDrop(offset) },
        { rotate: `${angle}rad` },
        { scale: interpolate(Math.abs(distance), [0, 1, 4], [1, 0.86, 0.74], Extrapolation.CLAMP) },
      ],
      backgroundColor: interpolateColor(Math.min(Math.abs(distance), 1), [0, 1], [c.light.colorPrimary, "#ffffff"]),
      borderColor: interpolateColor(
        Math.min(Math.abs(distance), 1),
        [0, 1],
        [c.light.colorPrimary, isToday ? c.light.colorPrimary : c.light.colorBorder],
      ),
    };
  });

  const weekdayRest = isToday ? c.light.colorPrimary : c.light.colorTextMuted;
  const dateRest = isToday ? c.light.colorPrimary : c.light.colorTextPrimary;
  const weekdayStyle = useAnimatedStyle(() => ({
    color: interpolateColor(Math.min(Math.abs((index * ITEM - scrollX.value) / ITEM), 1), [0, 1], ["#ffffff", weekdayRest]),
  }));
  const dateStyle = useAnimatedStyle(() => ({
    color: interpolateColor(Math.min(Math.abs((index * ITEM - scrollX.value) / ITEM), 1), [0, 1], ["#ffffff", dateRest]),
  }));
  const dotStyle = useAnimatedStyle(() => ({
    backgroundColor: busy
      ? interpolateColor(Math.min(Math.abs((index * ITEM - scrollX.value) / ITEM), 1), [0, 1], ["#ffffff", c.light.colorPrimary])
      : "transparent",
  }));

  return (
    <Pressable
      onPress={() => onPress(index)}
      style={styles.slot}
      accessibilityRole="button"
      accessibilityLabel={`${date.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}${isToday ? ", today" : ""}${busy ? "" : ", no lectures"}`}
    >
      <Animated.View style={[styles.card, cardStyle]}>
        <Animated.Text style={[styles.weekday, weekdayStyle]} maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1}>
          {weekday}
        </Animated.Text>
        <Animated.Text style={[styles.date, dateStyle]} maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1}>
          {date.getDate()}
        </Animated.Text>
        <Animated.View style={[styles.dot, dotStyle]} />
      </Animated.View>
    </Pressable>
  );
});

/**
 * A curved wheel of days: swipe or tap to pick a date. The day in the middle
 * is the selected one; days further out dip down the curve, tilt and fade.
 * A dot under a day means it has lectures; today is outlined.
 *
 * Covers `pastDays` before and `futureDays` after `now`.
 */
export default function DateWheel({ selected, onSelect, now, hasLectures, pastDays = 180, futureDays = 365 }) {
  const listRef = useRef(null);
  const [width, setWidth] = useState(0);
  const scrollX = useSharedValue(0);
  const lastTick = useSharedValue(-1);
  const settleTimer = useRef(null);

  const origin = useMemo(() => addDays(now, -pastDays), [now.toDateString(), pastDays]); // eslint-disable-line react-hooks/exhaustive-deps
  const dates = useMemo(
    () => Array.from({ length: pastDays + futureDays + 1 }, (_, i) => addDays(origin, i)),
    [origin, pastDays, futureDays],
  );
  const indexOf = useCallback(
    (date) => Math.max(0, Math.min(dates.length - 1, Math.round((addDays(date, 0) - origin) / 86400000))),
    [dates.length, origin],
  );
  const selectedIndex = indexOf(selected);

  // Keep the wheel on the selected day when it changes from outside (Today).
  const scrolledTo = useRef(null);
  useEffect(() => {
    if (!width || scrolledTo.current === selectedIndex) return;
    const first = scrolledTo.current === null;
    scrolledTo.current = selectedIndex;
    listRef.current?.scrollToOffset({ offset: selectedIndex * ITEM, animated: !first });
    if (first) scrollX.value = selectedIndex * ITEM;
  }, [selectedIndex, width, scrollX]);

  const settle = useCallback(
    (x) => {
      const index = Math.max(0, Math.min(dates.length - 1, Math.round(x / ITEM)));
      scrolledTo.current = index;
      if (Math.abs(x - index * ITEM) > 1) listRef.current?.scrollToOffset({ offset: index * ITEM, animated: true });
      if (index !== selectedIndex) onSelect(dates[index]);
    },
    [dates, onSelect, selectedIndex],
  );

  const tick = useCallback(() => {
    if (Platform.OS !== "web") Haptics.selectionAsync().catch(() => {});
  }, []);

  // A light tick each time a new day passes the middle.
  useAnimatedReaction(
    () => Math.round(scrollX.value / ITEM),
    (index, previous) => {
      if (previous !== null && index !== previous && index !== lastTick.value) {
        lastTick.value = index;
        scheduleOnRN(tick);
      }
    },
  );

  // The web has no momentum events: settle once scrolling has stopped.
  const onWebScroll = useCallback(
    (x) => {
      clearTimeout(settleTimer.current);
      settleTimer.current = setTimeout(() => settle(x), 140);
    },
    [settle],
  );
  useEffect(() => () => clearTimeout(settleTimer.current), []);

  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollX.value = e.contentOffset.x;
      if (Platform.OS === "web") scheduleOnRN(onWebScroll, e.contentOffset.x);
    },
  });

  const onPressDay = useCallback(
    (index) => {
      scrolledTo.current = index;
      listRef.current?.scrollToOffset({ offset: index * ITEM, animated: true });
      if (index !== selectedIndex) onSelect(dates[index]);
    },
    [dates, onSelect, selectedIndex],
  );

  const renderItem = useCallback(
    ({ item, index }) => (
      <Day
        date={item}
        index={index}
        scrollX={scrollX}
        isToday={compareDay(item, now) === 0}
        busy={hasLectures(item)}
        onPress={onPressDay}
      />
    ),
    [scrollX, now, hasLectures, onPressDay],
  );

  const side = Math.max(0, (width - ITEM) / 2);

  return (
    <View
      style={styles.wrap}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      accessibilityRole="adjustable"
      accessibilityLabel="Date"
      accessibilityValue={{ text: selected.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }) }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) => onPressDay(Math.max(0, Math.min(dates.length - 1, selectedIndex + (e.nativeEvent.actionName === "increment" ? 1 : -1))))}
    >
      <Track width={width} />
      {width ? (
        <Animated.FlatList
          ref={listRef}
          data={dates}
          horizontal
          keyExtractor={(d) => d.toDateString()}
          renderItem={renderItem}
          getItemLayout={(_, index) => ({ length: ITEM, offset: ITEM * index, index })}
          initialScrollIndex={selectedIndex}
          initialNumToRender={Math.ceil(width / ITEM) + 4}
          windowSize={5}
          showsHorizontalScrollIndicator={false}
          snapToInterval={ITEM}
          decelerationRate="fast"
          contentContainerStyle={{ paddingHorizontal: side }}
          onScroll={onScroll}
          scrollEventThrottle={16}
          onMomentumScrollEnd={(e) => settle(e.nativeEvent.contentOffset.x)}
          onScrollEndDrag={(e) => {
            // No momentum when the finger stops before letting go.
            if (Math.abs(e.nativeEvent.velocity?.x ?? 1) < 0.05) settle(e.nativeEvent.contentOffset.x);
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { height: HEIGHT, marginHorizontal: -20 },
  slot: { width: ITEM, height: HEIGHT, alignItems: "center", paddingTop: 4 },
  card: {
    width: CARD_W,
    minHeight: CARD_H,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 1,
    paddingVertical: 8,
  },
  weekday: { fontFamily: "Poppins_500Medium", fontSize: 11 },
  date: { fontFamily: "Poppins_700Bold", fontSize: 19, lineHeight: 26 },
  dot: { width: 5, height: 5, borderRadius: 3, marginTop: 2 },
});
