import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { colorPrimitives } from "../../../constants/theme";
import { lightModeStyles } from "../../../styles/theme/light";
import { dateLocale, t } from "../../../i18n/t";

const toLocalDateString = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const MAX_DAYS = 120;
// Cards are well over the 44pt / 48dp minimum touch target.
const CARD_W = 56;
const CARD_H = 72;
const GAP = 10;
const PITCH = CARD_W + GAP;
const MAX_SCALE = 1.3;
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
      const monthLabel = current.toLocaleDateString(dateLocale(), { month: "short" });
      const weekday = current.toLocaleDateString(dateLocale(), { weekday: "short" });
      const dayNumber = current.getDate();
      const value = toLocalDateString(current);

      temp.push({ monthLabel, weekday, dayNumber, value, isToday: current.getTime() === today.getTime(), date: new Date(current) });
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
    if (index >= 0) scrollRef.current?.scrollTo({ x: Math.max(0, index - 2) * PITCH, animated: true });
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
      style={{ flexGrow: 0 }}
      contentContainerStyle={{ columnGap: GAP, height: CARD_H }}
      showsHorizontalScrollIndicator={false}
      onScroll={handleScroll}
      scrollEventThrottle={16}
      onScrollBeginDrag={() => (userScrolling.current = true)}
      onMomentumScrollEnd={() => (userScrolling.current = false)}
    >
      {days.map((item) => {
        const isActive = selectedDate === item.value;
        const busy = hasLectures?.(item.date) ?? false;
        const tint = !isActive && item.isToday ? styles.todayText : null;

        return (
          <Pressable
            key={item.value}
            style={({ pressed }) => [
              styles.card,
              isActive ? styles.cardActive : styles.cardInactive,
              !isActive && item.isToday && styles.today,
              pressed && !isActive && styles.pressed,
            ]}
            onPress={() => handleSelect(item.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={`${item.isToday ? t("Today, ") : ""}${item.date.toLocaleDateString(dateLocale(), {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}${busy ? ", has lectures" : ""}`}
          >
            <Text
              style={[styles.weekday, isActive && styles.onPrimary, tint]}
              maxFontSizeMultiplier={MAX_SCALE}
              numberOfLines={1}
            >
              {item.weekday}
            </Text>
            <Text
              style={[styles.date, isActive && styles.onPrimary, tint]}
              maxFontSizeMultiplier={MAX_SCALE}
              numberOfLines={1}
            >
              {item.dayNumber}
            </Text>
            <Text
              style={[styles.month, isActive && styles.onPrimaryMuted]}
              maxFontSizeMultiplier={MAX_SCALE}
              numberOfLines={1}
            >
              {item.monthLabel}
            </Text>
            <View style={[styles.dot, busy && (isActive ? styles.dotOnPrimary : styles.dotBusy)]} />
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  card: {
    width: CARD_W,
    height: CARD_H,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  cardActive: { ...lightModeStyles.bgPrimary },
  cardInactive: { backgroundColor: "#ffffff", borderWidth: 1, borderColor: c.light.colorBorder },
  today: { borderColor: c.light.colorPrimary },
  pressed: { backgroundColor: c.light.colorSurface, transform: [{ scale: 0.96 }] },
  weekday: { fontFamily: "Poppins_500Medium", fontSize: 11, lineHeight: 15, color: c.light.colorTextMuted },
  date: { fontFamily: "Poppins_700Bold", fontSize: 19, lineHeight: 24, color: c.light.colorTextPrimary },
  month: { fontFamily: "Poppins_500Medium", fontSize: 10, lineHeight: 13, color: c.light.colorTextMuted },
  todayText: { color: c.light.colorPrimary },
  onPrimary: { color: "#ffffff" },
  onPrimaryMuted: { color: "rgba(255,255,255,0.8)" },
  dot: { width: 5, height: 5, borderRadius: 3, marginTop: 3 },
  dotBusy: { backgroundColor: c.light.colorPrimary },
  dotOnPrimary: { backgroundColor: "#ffffff" },
});

export default ScrollCalendar;
