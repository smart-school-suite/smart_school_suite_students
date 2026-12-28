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
  FadeInLeft,
  FadeInRight,
  FadeOutLeft,
  FadeOutRight,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";
import { FlagLine } from "../../assets/icons/FlagLine";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { compareDay } from "../../utils/schedule";
import { dateLocale, t } from "../../i18n/t";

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
// Past the first or last day the wheel only gives this fraction of the drag.
const RUBBER = 0.3;
// Stand-ins for "no limit" that worklets can compare against.
const NO_MIN = -1e6;
const NO_MAX = 1e6;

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
  const colors = useColors();
  const half = width / 2;
  const points = [];
  for (let x = -half; x <= half; x += 8) points.push(`${(half + x).toFixed(1)},${(CARD_H / 2 + 6 + arcDrop(x)).toFixed(1)}`);
  return (
    <Svg width={width} height={HEIGHT} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Path d={`M${points.join(" L")}`} stroke={colors.scheme === "dark" ? colors.primaryBorder : colors.avatarBg} strokeWidth={2} strokeDasharray="2 6" strokeLinecap="round" fill="none" />
    </Svg>
  );
});

/**
 * One day on the wheel. Only its position, tilt and the cross-fade between
 * its plain face and its selected face animate, all on the UI thread.
 */
/** Where a slot sits on the curve, how much it tilts, shrinks and fades. */
function useSlotPosition(index, offset, half) {
  return useAnimatedStyle(() => {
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
}

const Day = memo(function Day({ index, offset, half, weekday, date, isToday, busy }) {
  const position = useSlotPosition(index, offset, half);
  // The plain face fades out as the day reaches the middle, where the
  // selected face (white on the fixed blue highlight) fades in.
  const plain = useAnimatedStyle(() => ({ opacity: Math.min(Math.abs(index * ITEM - offset.value) / ITEM, 1) }));
  const selected = useAnimatedStyle(() => ({ opacity: 1 - Math.min(Math.abs(index * ITEM - offset.value) / ITEM, 1) }));
  const styles = useThemedStyles(makeStyles);
  const colors = useColors();

  const tint = isToday ? (colors.scheme === "dark" ? colors.primaryText : colors.primary) : null;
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
      <Animated.View style={[styles.card, styles.selectedFace, selected]}>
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

/** Marks the first or last day of the semester: the wheel stops here. */
const Cap = memo(function Cap({ index, offset, half, label, date }) {
  const position = useSlotPosition(index, offset, half);
  const styles = useThemedStyles(makeStyles);
  const colors = useColors();
  return (
    <Animated.View style={[styles.slot, position]} pointerEvents="none">
      <View style={[styles.card, styles.capCard]}>
        <FlagLine width={15} height={15} color={colors.textMuted} />
        <Text style={styles.capLabel} maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1}>
          {label}
        </Text>
        <Text style={styles.capDate} maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1} adjustsFontSizeToFit>
          {date}
        </Text>
      </View>
    </Animated.View>
  );
});

/**
 * The month and year of the day in the middle, in the space under it. When
 * the month changes it slides in from the side the wheel is turning towards.
 */
const MonthLabel = memo(function MonthLabel({ date, forward }) {
  const label = date.toLocaleDateString(dateLocale(), { month: "long", year: "numeric" });
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.month} pointerEvents="none">
      <Animated.Text
        key={label}
        entering={(forward ? FadeInRight : FadeInLeft).duration(240)}
        exiting={(forward ? FadeOutLeft : FadeOutRight).duration(180)}
        style={styles.monthText}
        maxFontSizeMultiplier={MAX_SCALE}
        numberOfLines={1}
      >
        {label}
      </Animated.Text>
    </View>
  );
});

/**
 * A curved wheel of days: drag, fling or tap to pick a date. The day in the
 * middle is the selected one; days further out dip down the curve, tilt and
 * fade. A dot under a day means it has lectures; today is outlined.
 * Given `minDate` / `maxDate` (the semester), it stops there: a flag card
 * marks each end and dragging past it only stretches a little.
 *
 * Built for speed: a fixed handful of day slots is reused as the wheel turns
 * (no list, nothing mounted mid-scroll), and the drag, fling and snap run on
 * the UI thread. React only hears about it when a new day reaches the middle
 * (to relabel the one slot that wrapped around) and when the wheel settles.
 */
export default function DateWheel({ selected, onSelect, now, hasLectures, minDate, maxDate }) {
  const styles = useThemedStyles(makeStyles);
  const [width, setWidth] = useState(0);
  // Day 0 is today at mount; the wheel runs on in both directions.
  const [origin] = useState(() => startOfDay(new Date()));
  const minIndex = minDate ? daysBetween(origin, minDate) : NO_MIN;
  const maxIndex = maxDate ? Math.max(minIndex, daysBetween(origin, maxDate)) : NO_MAX;
  const clampIndex = useCallback(
    (i) => {
      "worklet";
      return Math.max(minIndex, Math.min(maxIndex, i));
    },
    [minIndex, maxIndex],
  );
  const selectedIndex = clampIndex(daysBetween(origin, selected));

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
    () => clampIndex(Math.round(offset.value / ITEM)),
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
    const settleOn = (wanted, velocity = 0) => {
      "worklet";
      const target = clampIndex(wanted);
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
        // Beyond the semester's ends the wheel resists, like a rubber band.
        const raw = dragStart.value - e.translationX;
        const low = minIndex * ITEM;
        const high = maxIndex * ITEM;
        offset.value = raw < low ? low - (low - raw) * RUBBER : raw > high ? high + (raw - high) * RUBBER : raw;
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
        const target = clampIndex(Math.round(offset.value / ITEM) + by);
        offset.value = withTiming(target * ITEM, { duration: 220 }, (finished) => {
          if (finished) scheduleOnRN(commit, target);
        });
      },
    };
  }, [offset, dragStart, commit, width, clampIndex, minIndex, maxIndex]);

  // Which way the month label slides: towards the side the wheel turns to.
  const centerDate = addDays(origin, center);
  const monthKey = centerDate.getFullYear() * 12 + centerDate.getMonth();
  const lastMonth = useRef(monthKey);
  const forward = monthKey >= lastMonth.current;
  useEffect(() => {
    lastMonth.current = monthKey;
  }, [monthKey]);

  // The blue highlight steps aside while the wheel is pulled past an end.
  const highlightStyle = useAnimatedStyle(() => {
    const over = Math.max(minIndex * ITEM - offset.value, offset.value - maxIndex * ITEM, 0);
    return { opacity: 1 - Math.min(over / (ITEM * 0.6), 1) };
  });

  // The days in view plus a few either side, each in a slot keyed by its
  // place in a ring: moving one day on re-renders a single slot.
  const half = width / 2;
  const reach = Math.ceil(half / ITEM) + BUFFER;
  const ring = reach * 2 + 1;
  const days = [];
  if (width) {
    const capDate = (d) => d.toLocaleDateString(dateLocale(), { day: "numeric", month: "short" });
    for (let i = Math.max(center - reach, minIndex - 1); i <= Math.min(center + reach, maxIndex + 1); i++) {
      const key = ((i % ring) + ring) % ring;
      if (i === minIndex - 1 || i === maxIndex + 1) {
        const first = i === minIndex - 1;
        days.push(
          <Cap
            key={key}
            index={i}
            offset={offset}
            half={half}
            label={first ? t("Starts") : t("Ends")}
            date={capDate(first ? minDate : maxDate)}
          />,
        );
        continue;
      }
      const date = addDays(origin, i);
      days.push(
        <Day
          key={key}
          index={i}
          offset={offset}
          half={half}
          weekday={date.toLocaleDateString(dateLocale(), { weekday: "short" })}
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
        accessibilityLabel={t("Date")}
        accessibilityHint={t("Swipe left or right to choose a day")}
        accessibilityValue={{ text: selected.toLocaleDateString(dateLocale(), { weekday: "long", day: "numeric", month: "long" }) }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={(e) => step(e.nativeEvent.actionName === "increment" ? 1 : -1)}
      >
        {width ? (
          <>
            <Track width={width} />
            <Animated.View style={[styles.highlight, { left: half - CARD_W / 2 }, highlightStyle]} pointerEvents="none" />
            <MonthLabel date={centerDate} forward={forward} />
            <View style={[styles.stage, { left: half - ITEM / 2 }]} pointerEvents="none">
              {days}
            </View>
          </>
        ) : null}
      </View>
    </GestureDetector>
  );
}

// Colours come from the theme scope (light outside one, e.g. on Home).
const makeStyles = (c) => StyleSheet.create({
  wrap: { height: HEIGHT, marginHorizontal: -20, overflow: "hidden" },
  stage: { position: "absolute", top: 0, width: ITEM, height: HEIGHT },
  // Sits under the middle day, where the curve leaves room.
  month: { position: "absolute", top: CARD_H + 14, left: 0, right: 0, height: 22 },
  // Absolute, so the outgoing and incoming months cross in the same spot.
  monthText: {
    position: "absolute",
    left: 0,
    right: 0,
    textAlign: "center",
    fontFamily: "Poppins_600SemiBold",
    fontSize: 13,
    lineHeight: 20,
    letterSpacing: 0.2,
    color: c.textSecondary,
  },
  highlight: {
    position: "absolute",
    top: 4,
    width: CARD_W,
    height: CARD_H,
    borderRadius: 18,
    backgroundColor: c.primary,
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
  // Laid exactly over the plain face (both centred in the slot), so the
  // selected day's text sits in the middle of the blue highlight.
  selectedFace: { position: "absolute", top: 0, left: (ITEM - CARD_W) / 2 },
  plainCard: { borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
  todayCard: { borderColor: c.primary },
  weekday: { fontFamily: "Poppins_500Medium", fontSize: 11, color: c.textMuted },
  date: { fontFamily: "Poppins_700Bold", fontSize: 19, lineHeight: 26, color: c.textPrimary },
  onPrimary: { color: "#ffffff" },
  dot: { width: 5, height: 5, borderRadius: 3, marginTop: 2 },
  dotBusy: { backgroundColor: c.primary },
  dotOnPrimary: { backgroundColor: "#ffffff" },
  capCard: { borderWidth: 1, borderStyle: "dashed", borderColor: c.border, backgroundColor: c.cardMuted, paddingHorizontal: 3 },
  capLabel: { fontFamily: "Poppins_500Medium", fontSize: 10, color: c.textMuted },
  capDate: { fontFamily: "Poppins_600SemiBold", fontSize: 11, color: c.textSecondary },
});
