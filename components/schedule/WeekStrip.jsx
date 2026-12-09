import { Pressable, StyleSheet, Text, View } from "react-native";
import { Back } from "../../assets/icons/Back";
import { Forward } from "../../assets/icons/Forward";
import { colorPrimitives } from "../../constants/theme";
import { compareDay } from "../../utils/schedule";

const c = colorPrimitives;

/** "December 2026", or "Dec – Jan 2027" when the week spans two months. */
const monthLabel = (dates) => {
  const first = dates[0];
  const last = dates[dates.length - 1];
  if (first.getMonth() === last.getMonth()) {
    return first.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  }
  const a = first.toLocaleDateString("en-GB", { month: "short", ...(first.getFullYear() !== last.getFullYear() && { year: "numeric" }) });
  const b = last.toLocaleDateString("en-GB", { month: "short", year: "numeric" });
  return `${a} – ${b}`;
};

function NavButton({ label, onPress, children }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.nav, pressed && styles.navPressed]}
    >
      {children}
    </Pressable>
  );
}

/**
 * Month + week navigation and the 7 days of the week. A dot under a day
 * means it has lectures; today is outlined, the selected day is filled.
 */
export default function WeekStrip({ dates, selected, now, hasLectures, onSelect, onPrevWeek, onNextWeek, onToday }) {
  const showToday = !dates.some((d) => compareDay(d, now) === 0) || compareDay(selected, now) !== 0;
  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <Text style={styles.month}>{monthLabel(dates)}</Text>
        <View style={styles.navRow}>
          {showToday ? (
            <Pressable
              onPress={onToday}
              accessibilityRole="button"
              style={({ pressed }) => [styles.today, pressed && styles.navPressed]}
            >
              <Text style={styles.todayText}>Today</Text>
            </Pressable>
          ) : null}
          <NavButton label="Previous week" onPress={onPrevWeek}>
            <Back width={18} height={18} color={c.light.colorTextPrimary} />
          </NavButton>
          <NavButton label="Next week" onPress={onNextWeek}>
            <Forward width={18} height={18} color={c.light.colorTextPrimary} />
          </NavButton>
        </View>
      </View>

      <View style={styles.days} accessibilityRole="tablist">
        {dates.map((d) => {
          const isSelected = compareDay(d, selected) === 0;
          const isToday = compareDay(d, now) === 0;
          const busy = hasLectures(d);
          const weekday = d.toLocaleDateString("en-GB", { weekday: "short" });
          return (
            <Pressable
              key={d.toDateString()}
              onPress={() => onSelect(d)}
              accessibilityRole="tab"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`${d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}${isToday ? ", today" : ""}${busy ? "" : ", no lectures"}`}
              style={({ pressed }) => [
                styles.day,
                isToday && !isSelected && styles.dayToday,
                isSelected && styles.daySelected,
                pressed && !isSelected && styles.navPressed,
              ]}
            >
              <Text style={[styles.weekday, isSelected && styles.onPrimary, isToday && !isSelected && styles.todayColor]}>
                {weekday}
              </Text>
              <Text style={[styles.date, isSelected && styles.onPrimary, isToday && !isSelected && styles.todayColor]}>
                {d.getDate()}
              </Text>
              <View
                style={[
                  styles.dot,
                  { backgroundColor: busy ? (isSelected ? "#ffffff" : c.light.colorPrimary) : "transparent" },
                ]}
              />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  month: { fontFamily: "Poppins_600SemiBold", fontSize: 16, color: c.light.colorTextPrimary },
  navRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  nav: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: c.light.colorBorder,
    backgroundColor: "#ffffff",
  },
  navPressed: { backgroundColor: c.primary[50] },
  today: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    justifyContent: "center",
    borderWidth: 1,
    borderColor: c.light.colorBorder,
    backgroundColor: "#ffffff",
  },
  todayText: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.light.colorPrimary },
  days: { flexDirection: "row", gap: 6 },
  day: {
    flex: 1,
    alignItems: "center",
    gap: 2,
    paddingTop: 10,
    paddingBottom: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.light.colorBorder,
    backgroundColor: "#ffffff",
  },
  dayToday: { borderColor: c.light.colorPrimary },
  daySelected: { backgroundColor: c.light.colorPrimary, borderColor: c.light.colorPrimary },
  weekday: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.light.colorTextMuted },
  date: { fontFamily: "Poppins_700Bold", fontSize: 17, color: c.light.colorTextPrimary },
  onPrimary: { color: "#ffffff" },
  todayColor: { color: c.light.colorPrimary },
  dot: { width: 5, height: 5, borderRadius: 3, marginTop: 2 },
});
