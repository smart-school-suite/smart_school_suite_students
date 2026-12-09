import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text } from "react-native";
import { lightModeStyles } from "../../../styles/theme/light";
import { utilityStyles } from "../../../styles/utility";

const toLocalDateString = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const MAX_DAYS = 120;

// Pass `value` to control the selected day from the parent (optional).
function ScrollCalendar({ startDate, endDate, onSelect, value }) {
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

      temp.push({ monthLabel, dayNumber, value });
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

  const handleSelect = (value) => {
    setSelectedDate(value);
    onSelect?.(value);
  };

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      contentContainerStyle={{ columnGap: 8, height: 55 }}
      showsHorizontalScrollIndicator={false}
    >
      {days.map((item) => {
        const isActive = selectedDate === item.value;

        return (
          <Pressable
            key={item.value}
            style={[
              styles.tabContainer,
              isActive ? styles.tabContainerActive : styles.tabContainerInactive,
            ]}
            onPress={() => handleSelect(item.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={`${item.monthLabel} ${item.dayNumber}`}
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
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  tabContainer: {
    ...utilityStyles.pXs,
    ...utilityStyles.flexCol,
    ...utilityStyles.gXs,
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
    borderWidth: 0.5,
    borderColor: "#ccc",
  },
  tabTextActive: {
    ...lightModeStyles.colorOnPrimary,
  },
  tabTextInactive: {
    ...lightModeStyles.textLight,
  },
});

export default ScrollCalendar;
