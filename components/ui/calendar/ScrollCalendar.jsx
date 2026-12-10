import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { colorPrimitives } from "../../../constants/theme";
import { lightModeStyles } from "../../../styles/theme/light";
import { utilityStyles } from "../../../styles/utility";

const toLocalDateString = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const MAX_DAYS = 120;
const PITCH = 53; // card width 45 + gap 8
const c = colorPrimitives;

// A light tick, like the Schedule wheel. No-op on web.
const tick = () => {
  if (Platform.OS !== "web") Haptics.selectionAsync().catch(() => {});
};

// Pass `value` to control the selected day from the parent (optional).
// `hasLectures(date)` (optional) puts a dot under days that have lectures.
function ScrollCalendar({ startDate, endDate, onSelect, value, hasLectures }) {
  const [internalDate, setSelectedDate] = useState(null);
  const selectedDate = value ?? internalDate;
  const scrollRef = useRef(null);
  const [days, setDays] = useState([]);
  // Keeps the latest callback without re-running the effect on every render.
  const onSelectRef = useRef(onSelect);
  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    // "YYYY-MM-DD" is read as a local date (new Date() would read it as UTC).
    const toDateObj = (d) => {
      if (!d) return null;
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d));
      const date = match
        ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
        : new Date(d);
      return isNaN(date.getTime()) ? null : date;
    };

    const providedStart = toDateObj(startDate);
    const providedEnd = toDateObj(endDate);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let rangeStart, rangeEnd;

    if (providedStart && providedEnd && providedStart <= providedEnd) {
      rangeStart = new Date(providedStart);
      rangeEnd = new Date(providedEnd);
    } else {
      rangeStart = new Date(today);
      rangeEnd = new Date(today);
      rangeEnd.setDate(today.getDate() + 13);
    }

    rangeStart.setHours(0, 0, 0, 0);
    rangeEnd.setHours(0, 0, 0, 0);

    // Generate date list
    const temp = [];
    let current = new Date(rangeStart);

    // Cap the range so bad dates can never build a huge list.
    while (current <= rangeEnd && temp.length < MAX_DAYS) {
      const monthLabel = current.toLocaleDateString("en-US", { month: "short" });
      const dayNumber = current.getDate();
      const value = toLocalDateString(current);

      temp.push({ monthLabel, dayNumber, value, isToday: current.getTime() === today.getTime(), date: new Date(current) });
      current.setDate(current.getDate() + 1);
    }

    setDays(temp);

    // Initial selection
    const initial = providedStart
      ? toLocalDateString(providedStart)
      : toLocalDateString(today);

    setSelectedDate(initial);
    onSelectRef.current?.(initial);
  }, [startDate, endDate]);

  // Keep the selected day in view when it is changed from outside.
  useEffect(() => {
    const index = days.findIndex((d) => d.value === selectedDate);
    if (index >= 0) scrollRef.current?.scrollTo({ x: Math.max(0, index - 2) * 53, animated: true });
  }, [selectedDate, days]);

  // Tick once each time a day passes the left edge while the user scrolls
  // (not while the list scrolls itself to the selected day).
  const lastIndex = useRef(null);
  const userScrolling = useRef(false);
  const handleScroll = (e) => {
    const index = Math.round(e.nativeEvent.contentOffset.x / PITCH);
    if (userScrolling.current && lastIndex.current !== null && index !== lastIndex.current) tick();
    lastIndex.current = index;
  };

  const handleSelect = (value) => {
    userScrolling.current = false;
    if (value !== selectedDate) tick();
    setSelectedDate(value);
    onSelect?.(value);
  };

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      contentContainerStyle={{ columnGap: 8, height: 55 }}
      showsHorizontalScrollIndicator={false}
      onScroll={handleScroll}
      scrollEventThrottle={16}
      onScrollBeginDrag={() => (userScrolling.current = true)}
      onMomentumScrollEnd={() => (userScrolling.current = false)}
    >
      {days.map((item) => {
        const isActive = selectedDate === item.value;
        const busy = hasLectures?.(item.date) ?? false;

        return (
          <Pressable
            key={item.value}
            style={[
              styles.tabContainer,
              isActive ? styles.tabContainerActive : styles.tabContainerInactive,
              !isActive && item.isToday && styles.today,
            ]}
            onPress={() => handleSelect(item.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={`${item.monthLabel} ${item.dayNumber}${busy ? ", has lectures" : ""}`}
          >
            <Text
              style={[
                utilityStyles.fontMedium,
                utilityStyles.textXs,
                isActive ? styles.tabTextActive : styles.tabTextInactive,
              ]}
            >
              {item.monthLabel}
            </Text>

            <Text
              style={[
                utilityStyles.textXs,
                utilityStyles.fontBold,
                isActive ? styles.tabTextActive : styles.tabTextInactive,
              ]}
            >
              {item.dayNumber}
            </Text>
            <View style={[styles.dot, busy && (isActive ? styles.dotOnPrimary : styles.dotBusy)]} />
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  tabContainer: {
    ...utilityStyles.flexCol,
    justifyContent: "center",
    rowGap: 2,
    ...lightModeStyles.bgPrimary,
    ...utilityStyles.alignCenter,
    ...utilityStyles.roundedXl,
    width: 45,
    height: 55,
  },
  tabContainerActive: {
    ...lightModeStyles.bgPrimary,
  },
  tabContainerInactive: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: c.light.colorBorder,
  },
  today: { borderColor: c.light.colorPrimary },
  dot: { width: 5, height: 5, borderRadius: 3 },
  dotBusy: { backgroundColor: c.light.colorPrimary },
  dotOnPrimary: { backgroundColor: "#ffffff" },
  tabTextActive: {
    ...lightModeStyles.colorOnPrimary,
  },
  tabTextInactive: {
    ...lightModeStyles.textLight,
  },
});

export default ScrollCalendar;
