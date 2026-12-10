import { useCallback, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import { CalendarLine } from "../../assets/icons/CalendarLine";
import DateWheel from "../../components/schedule/DateWheel";
import { BreakRow, LectureRow } from "../../components/schedule/LectureRow";
import { EmptyState } from "../../components/ui/QueryState";
import { colorPrimitives } from "../../constants/theme";
import { useNow } from "../../hooks/useNow";
import { semesterTimetableResponse } from "../../mocks/home";
import { atTime, compareDay, formatClock, getDaySchedule } from "../../utils/schedule";
import { courseLectures, toWeekAgenda } from "../../utils/scheduleData";
import { getAcademicLine } from "../../utils/student";

const c = colorPrimitives;

// Until the API is wired in, the mock stands in for its response.
const MOCK_WEEK = toWeekAgenda(semesterTimetableResponse);

const addDays = (date, n) => {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
};

function ScheduleScreen({ week = MOCK_WEEK }) {
  const now = useNow(30000);
  const user = useSelector((state) => state.auth.user);
  const academicLine = getAcademicLine(user);
  const [selected, setSelected] = useState(() => new Date());
  const hasLectures = useCallback((d) => (week[d.getDay()] ?? []).some((s) => !s.break), [week]);

  const isToday = compareDay(selected, now) === 0;

  // Lectures get a status (live / up next / done) for today; breaks sit between them.
  const agenda = useMemo(() => {
    const daySlots = week[selected.getDay()] ?? [];
    const lectures = getDaySchedule(
      daySlots.filter((s) => !s.break),
      selected,
      now,
    );
    const breaks = daySlots
      .filter((s) => s.break)
      .map((s) => ({ ...s, start: atTime(selected, s.start_time), end: atTime(selected, s.end_time) }));
    return [...lectures, ...breaks].sort((a, b) => a.start - b.start);
  }, [week, selected, now]);

  const lectures = agenda.filter((a) => !a.break);
  const summary = lectures.length
    ? `${lectures.length} ${lectures.length === 1 ? "lecture" : "lectures"} · ${formatClock(lectures[0].start)} – ${formatClock(lectures[lectures.length - 1].end)}`
    : null;
  const dayTitle = isToday
    ? "Today"
    : compareDay(selected, addDays(now, 1)) === 0
      ? "Tomorrow"
      : selected.toLocaleDateString("en-GB", { weekday: "long" });

  const open = (lecture) =>
    SheetManager.show("lecture-sheet", { payload: { lecture, week: courseLectures(week, lecture.course_id) } });

  const weekday = selected.toLocaleDateString("en-GB", { weekday: "long" });
  // Narrow screens get "Dec 2026" so the title keeps its room.
  const { width } = useWindowDimensions();
  const month = selected.toLocaleDateString("en-GB", { month: width < 380 ? "short" : "long", year: "numeric" });

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title} accessibilityRole="header">
            Schedule
          </Text>
          <Pressable
            onPress={() => setSelected(new Date())}
            accessibilityRole="button"
            accessibilityLabel={`${month}. Go to today`}
            style={({ pressed }) => [styles.monthPill, pressed && styles.monthPillPressed]}
          >
            <CalendarLine width={16} height={16} color={c.light.colorTextPrimary} />
            <Text style={styles.monthText} numberOfLines={1}>
              {month}
            </Text>
          </Pressable>
        </View>
        {academicLine ? <Text style={styles.subtitle}>{academicLine}</Text> : null}

        <DateWheel selected={selected} onSelect={setSelected} now={now} hasLectures={hasLectures} />

        <View style={styles.dayHeader}>
          <View style={styles.heading}>
            <Text style={styles.dayTitle} accessibilityRole="header" numberOfLines={1}>
              {dayTitle}
              <Text style={styles.dayDate}>
                {"  "}
                {selected.toLocaleDateString("en-GB", { day: "numeric", month: "long" })}
              </Text>
            </Text>
            {summary ? <Text style={styles.daySummary}>{summary}</Text> : null}
          </View>
          {!isToday ? (
            <Pressable
              onPress={() => setSelected(new Date())}
              accessibilityRole="button"
              hitSlop={8}
              style={({ pressed }) => [styles.todayButton, pressed && styles.monthPillPressed]}
            >
              <Text style={styles.todayText}>Today</Text>
            </Pressable>
          ) : null}
        </View>

        {agenda.length ? (
          <View style={styles.agenda} key={selected.toDateString()}>
            {agenda.map((item, i) =>
              item.break ? (
                <BreakRow key={item.id} item={item} index={i} />
              ) : (
                <LectureRow key={item.id} item={item} index={i} isToday={isToday} onPress={() => open(item)} />
              ),
            )}
          </View>
        ) : (
          <EmptyState
            mascot="happy"
            title={`No lectures ${isToday ? "today" : `on ${weekday}`}`}
            message="Nothing on the timetable. Enjoy the free time!"
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
export default ScheduleScreen;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#ffffff" },
  scroll: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 32, gap: 16 },
  header: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: -14 },
  heading: { flex: 1, minWidth: 0, gap: 2 },
  title: { flexShrink: 0, fontFamily: "Poppins_700Bold", fontSize: 28, lineHeight: 38, color: c.light.colorTextPrimary },
  subtitle: { fontFamily: "Poppins_500Medium", fontSize: 14, color: c.light.colorTextSecondary },
  monthPill: {
    flexShrink: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: c.light.colorSurface,
  },
  monthPillPressed: { backgroundColor: c.primary[50] },
  monthText: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.light.colorTextPrimary },
  dayHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  dayTitle: { fontFamily: "Poppins_700Bold", fontSize: 18, lineHeight: 26, color: c.light.colorTextPrimary },
  dayDate: { fontFamily: "Poppins_500Medium", fontSize: 14, color: c.light.colorTextMuted },
  daySummary: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.light.colorTextSecondary },
  todayButton: {
    flexShrink: 0,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: c.light.colorBorder,
  },
  todayText: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.light.colorPrimary },
  agenda: { gap: 12 },
});
