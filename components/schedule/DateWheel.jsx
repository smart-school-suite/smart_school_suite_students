import * as Haptics from "expo-haptics";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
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
// Extra days kept ready on each side, so a fast fling never shows a gap.
const BUFFER = 4;
// How far a fling carries: velocity (px/s) times this many seconds.
const FLING = 0.28;
// Slower than this (px/s) and letting go is not a fling.
const MIN_FLING = 350;
const SPRING = { damping: 28, stiffness: 210, mass: 1 };

const DAY_MS = 86400000;
const startOfDay = (date) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};
const addDays = (date, n) => {
  const d = startOfDay(date);
  d.setDate(d.getDate() + n);
  return d;
};
const daysBetween = (from, to) => Math.round((startOfDay(to) - startOfDay(from)) / DAY_MS);

/** How far below the top of the circle a point `x` from its centre sits. */
const arcDrop = (x) => {
  "worklet";
  const clamped = Math.min(Math.abs(x), RADIUS * 0.95);
  return RADIUS - Math.sqrt(RADIUS * RADIUS - clamped * clamped);
};

/** The curve the days ride on, drawn once behind them. */
const Track = memo(function Track({ width }) {
  const half = width / 2;
  const points = [];
  for (let x = -half; x <= half; x += 8) points.push(`${(half + x).toFixed(1)},${(CARD_H / 2 + 6 + arcDrop(x)).toFixed(1)}`);
  return (
    <Svg width={width} height={HEIGHT} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Path d={`M${points.join(" L")}`} stroke={c.primary[100]} strokeWidth={2} strokeDasharray="2 6" strokeLinecap="round" fill="none" />
    </Svg>
  );
});

/**
 * One day on the wheel. Only its position, tilt and the cross-fade between
 * its plain face and its selected face animate, all on the UI thread.
 */
const Day = memo(function Day({ index, offset, half, weekday, date, isToday, busy }) {
  const position = useAnimatedStyle(() => {
    const x = index * ITEM - offset.value;
    const distance = Math.abs(x) / ITEM;
    if (Math.abs(x) > half + ITEM) return { opacity: 0, transform: [{ translateX: x }] };
    const angle = Math.asin(Math.max(-0.95, Math.min(0.95, x / RADIUS)));
    return {
      opacity: distance < 3 ? 1 - distance * 0.08 : Math.max(0.2, 0.76 - (distance - 3) * 0.18),
      transform: [
        { translateX: x },
        { translateY: arcDrop(x) },
        { rotate: `${angle}rad` },
        { scale: distance < 1 ? 1 - distance * 0.14 : Math.max(0.74, 0.86 - (distance - 1) * 0.04) },
      ],
    };
  });
  // The plain face fades out as the day reaches the middle, where the
  // selected face (white on the fixed blue highlight) fades in.
  const plain = useAnimatedStyle(() => ({ opacity: Math.min(Math.abs(index * ITEM - offset.value) / ITEM, 1) }));
  const selected = useAnimatedStyle(() => ({ opacity: 1 - Math.min(Math.abs(index * ITEM - offset.value) / ITEM, 1) }));

  const tint = isToday ? c.light.colorPrimary : null;
  return (
    <Animated.View style={[styles.slot, position]} pointerEvents="none">
      <Animated.View style={[styles.card, styles.plainCard, isToday && styles.todayCard, plain]}>
        <Text style={[styles.weekday, tint && { color: tint }]} maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1}>
          {weekday}
        </Text>
        <Text style={[styles.date, tint && { color: tint }]} maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1}>
          {date}
        </Text>
        <View style={[styles.dot, busy && styles.dotBusy]} />
      </Animated.View>
      <Animated.View style={[styles.card, StyleSheet.absoluteFill, selected]}>
        <Text style={[styles.weekday, styles.onPrimary]} maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1}>
          {weekday}
        </Text>
        <Text style={[styles.date, styles.onPrimary]} maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1}>
          {date}
        </Text>
        <View style={[styles.dot, busy && styles.dotOnPrimary]} />
      </Animated.View>
    </Animated.View>
  );
});

/**
 * A curved wheel of days: drag, fling or tap to pick a date. The day in the
 * middle is the selected one; days further out dip down the curve, tilt and
 * fade. A dot under a day means it has lectures; today is outlined.
 *
 * Built for speed: a fixed handful of day slots is reused as the wheel turns
 * (no list, nothing mounted mid-scroll), and the drag, fling and snap run on
 * the UI thread. React only hears about it when a new day reaches the middle
 * (to relabel the one slot that wrapped around) and when the wheel settles.
 */
export default function DateWheel({ selected, onSelect, now, hasLectures }) {
  const [width, setWidth] = useState(0);
  // Day 0 is today at mount; the wheel runs on in both directions.
  const [origin] = useState(() => startOfDay(new Date()));
  const selectedIndex = daysBetween(origin, selected);

  const offset = useSharedValue(selectedIndex * ITEM);
  const dragStart = useSharedValue(0);
  const [center, setCenter] = useState(selectedIndex);
  const committed = useRef(selectedIndex);

  const commit = useCallback(
    (index) => {
      committed.current = index;
      setCenter(index);
      if (index !== daysBetween(origin, selected)) onSelect(addDays(origin, index));
    },
    [onSelect, origin, selected],
  );

  const onCenterChange = useCallback((index) => {
    setCenter(index);
    if (Platform.OS !== "web") Haptics.selectionAsync().catch(() => {});
  }, []);

  // A new day in the middle: relabel the slot that wrapped round, and tick.
  useAnimatedReaction(
    () => Math.round(offset.value / ITEM),
    (index, previous) => {
      if (previous !== null && index !== previous) scheduleOnRN(onCenterChange, index);
    },
  );

  // Glide to a day picked from outside the wheel (the Today button). Far
  // jumps start a week away so the wheel doesn't spin through months.
  useEffect(() => {
    if (selectedIndex === committed.current) return;
    committed.current = selectedIndex;
    cancelAnimation(offset);
    const from = Math.round(offset.value / ITEM);
    if (Math.abs(selectedIndex - from) > 14) {
      offset.value = (selectedIndex + (selectedIndex > from ? -7 : 7)) * ITEM;
    }
    offset.value = withTiming(selectedIndex * ITEM, { duration: 380, easing: Easing.out(Easing.cubic) });
    setCenter(selectedIndex);
  }, [selectedIndex, offset]);

  const { gesture, step } = useMemo(() => {
    const settleOn = (target, velocity = 0) => {
      "worklet";
      offset.value = withSpring(target * ITEM, { ...SPRING, velocity }, (finished) => {
        if (finished) scheduleOnRN(commit, target);
      });
    };

    const pan = Gesture.Pan()
      .activeOffsetX([-8, 8])
      .failOffsetY([-12, 12])
      .onBegin(() => {
        cancelAnimation(offset);
        dragStart.value = offset.value;
      })
      .onUpdate((e) => {
        offset.value = dragStart.value - e.translationX;
      })
      .onEnd((e) => {
        // Only a real fling carries the wheel on; a slow drag lands where it is.
        const velocity = Math.abs(e.velocityX) < MIN_FLING ? 0 : e.velocityX;
        settleOn(Math.round((offset.value - velocity * FLING) / ITEM), -velocity);
      })
      .onFinalize((e, success) => {
        // A touch that never became a drag still leaves the wheel on a day.
        if (!success && offset.value % ITEM !== 0) settleOn(Math.round(offset.value / ITEM));
      });

    const tap = Gesture.Tap()
      .maxDuration(300)
      .onEnd((e) => {
        settleOn(Math.round((offset.value + e.x - width / 2) / ITEM));
      });

    return {
      gesture: Gesture.Race(pan, tap),
      step: (by) => {
        const target = Math.round(offset.value / ITEM) + by;
        offset.value = withTiming(target * ITEM, { duration: 220 }, (finished) => {
          if (finished) scheduleOnRN(commit, target);
        });
      },
    };
  }, [offset, dragStart, commit, width]);

  // The days in view plus a few either side, each in a slot keyed by its
  // place in a ring: moving one day on re-renders a single slot.
  const half = width / 2;
  const reach = Math.ceil(half / ITEM) + BUFFER;
  const ring = reach * 2 + 1;
  const days = [];
  if (width) {
    for (let i = center - reach; i <= center + reach; i++) {
      const date = addDays(origin, i);
      days.push(
        <Day
          key={((i % ring) + ring) % ring}
          index={i}
          offset={offset}
          half={half}
          weekday={date.toLocaleDateString("en-GB", { weekday: "short" })}
          date={date.getDate()}
          isToday={compareDay(date, now) === 0}
          busy={hasLectures(date)}
        />,
      );
    }
  }

  return (
    <GestureDetector gesture={gesture}>
      <View
        style={styles.wrap}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Date"
        accessibilityHint="Swipe left or right to choose a day"
        accessibilityValue={{ text: selected.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }) }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={(e) => step(e.nativeEvent.actionName === "increment" ? 1 : -1)}
      >
        {width ? (
          <>
            <Track width={width} />
            <View style={[styles.highlight, { left: half - CARD_W / 2 }]} pointerEvents="none" />
            <View style={[styles.stage, { left: half - ITEM / 2 }]} pointerEvents="none">
              {days}
            </View>
          </>
        ) : null}
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  wrap: { height: HEIGHT, marginHorizontal: -20, overflow: "hidden" },
  stage: { position: "absolute", top: 0, width: ITEM, height: HEIGHT },
  highlight: {
    position: "absolute",
    top: 4,
    width: CARD_W,
    height: CARD_H,
    borderRadius: 18,
    backgroundColor: c.light.colorPrimary,
  },
  slot: { position: "absolute", top: 4, left: 0, width: ITEM, alignItems: "center" },
  card: {
    width: CARD_W,
    height: CARD_H,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    gap: 1,
  },
  plainCard: { borderWidth: 1, borderColor: c.light.colorBorder, backgroundColor: "#ffffff" },
  todayCard: { borderColor: c.light.colorPrimary },
  weekday: { fontFamily: "Poppins_500Medium", fontSize: 11, color: c.light.colorTextMuted },
  date: { fontFamily: "Poppins_700Bold", fontSize: 19, lineHeight: 26, color: c.light.colorTextPrimary },
  onPrimary: { color: "#ffffff" },
  dot: { width: 5, height: 5, borderRadius: 3, marginTop: 2 },
  dotBusy: { backgroundColor: c.light.colorPrimary },
  dotOnPrimary: { backgroundColor: "#ffffff" },
});
