import { useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { CalendarCheckLine } from "../../assets/icons/CalendarCheckLine";
import { CheckFilled } from "../../assets/icons/CheckFilled";
import { colorPrimitives } from "../../constants/theme";
import { useNow } from "../../hooks/useNow";
import { compareDay, fromDateKey, getDaySchedule, toDateKey } from "../../utils/schedule";
import ScrollCalendar from "../ui/calendar/ScrollCalendar";
import SectionHeader from "./SectionHeader";
import TimetableCard from "./TimetableCard";

const GAP = 12;
const c = colorPrimitives;

/**
 * Day picker + the classes of the chosen day. For today, statuses (ongoing,
 * up next, later, done), countdowns and progress update live, and the list
 * scrolls itself to the class that matters right now.
 *
 * `timetable` is keyed by weekday (0 = Sunday) -> list of classes with
 * start_time / end_time as "HH:mm".
 */
export default function LiveTimetable({ timetable }) {
  const now = useNow(15000);
  const { width: screenWidth } = useWindowDimensions();
  const cardWidth = Math.min(Math.round(screenWidth * 0.8), 340);
  const [dateKey, setDateKey] = useState(() => toDateKey(new Date()));

  const day = fromDateKey(dateKey) ?? now;
  const dayCmp = compareDay(day, now);
  const isToday = dayCmp === 0;
  const items = useMemo(
    () => getDaySchedule(timetable?.[day.getDay()], day, now),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [timetable, dateKey, now],
  );

  const ongoing = items.find((i) => i.status === "ongoing");
  const next = items.find((i) => i.status === "next");
  const focus = isToday ? ongoing ?? next : null;
  const focusIndex = focus ? items.indexOf(focus) : 0;

  // Keep the class that matters in view: on mount, when the day changes and
  // when a class starts or ends (focus moves). Not on every tick.
  const listRef = useRef(null);
  const scrollToIndex = (index, animated = true) =>
    listRef.current?.scrollTo({ x: Math.max(0, index) * (cardWidth + GAP), animated });
  useEffect(() => {
    const t = setTimeout(() => scrollToIndex(focusIndex), 50);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateKey, focusIndex, cardWidth]);

  const caption = `${day.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "short",
  })} · ${items.length ? `${items.length} ${items.length === 1 ? "lecture" : "lectures"}` : "No lectures"}`;

  return (
    <View style={styles.section}>
      <SectionHeader
        title={isToday ? "Today's lectures" : dayCmp < 0 ? "Past lectures" : "Upcoming lectures"}
        caption={caption}
        actionLabel={isToday ? undefined : "Today"}
        onAction={() => setDateKey(toDateKey(new Date()))}
      />

      <View style={{ height: 72 }}>
        <ScrollCalendar
          value={dateKey}
          onSelect={setDateKey}
          hasLectures={(d) => (timetable?.[d.getDay()] ?? []).length > 0}
        />
      </View>

      {/* Only once the day is over: while a class is on or coming up, the
          card itself says so, and a second "Live" strip read as two things
          happening at once. */}
      {isToday && items.length && !ongoing && !next ? (
        <View style={styles.banner}>
          <CheckFilled width={16} height={16} color={c.fern[600]} />
          <Text style={styles.bannerText} numberOfLines={1}>
            All lectures are over for today
          </Text>
        </View>
      ) : null}

      {items.length ? (
        <ScrollView
          ref={listRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={cardWidth + GAP}
          decelerationRate="fast"
          contentContainerStyle={{ columnGap: GAP, paddingRight: 20 }}
        >
          {items.map((item) => (
            <TimetableCard key={item.id} item={item} width={cardWidth} isToday={isToday} />
          ))}
        </ScrollView>
      ) : (
        <View style={styles.empty}>
          <CalendarCheckLine width={28} height={28} color={c.light.colorTextMuted} />
          <Text style={styles.emptyTitle}>No lectures scheduled</Text>
          <Text style={styles.emptyText}>Enjoy your free day — pick another day to see its lectures.</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 12 },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: c.fern[100],
    backgroundColor: c.fern[50],
  },
  bannerText: { fontFamily: "Poppins_500Medium", fontSize: 13, flexShrink: 1, color: c.fern[700] },
  empty: {
    alignItems: "center",
    gap: 6,
    paddingVertical: 28,
    paddingHorizontal: 24,
    borderRadius: 20,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: c.light.colorBorder,
    backgroundColor: "#ffffff",
  },
  emptyTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.light.colorTextPrimary },
  emptyText: {
    fontFamily: "Poppins_400Regular",
    fontSize: 13,
    textAlign: "center",
    color: c.light.colorTextMuted,
  },
});
