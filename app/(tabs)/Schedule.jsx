import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import { BreakRow, LectureRow } from "../../components/schedule/LectureRow";
import WeekStrip from "../../components/schedule/WeekStrip";
import { colorPrimitives } from "../../constants/theme";
import { useNow } from "../../hooks/useNow";
import { semesterTimetableResponse } from "../../mocks/home";
import { atTime, compareDay, formatClock, getDaySchedule } from "../../utils/schedule";
import { courseLectures, startOfWeek, toWeekAgenda, weekDates } from "../../utils/scheduleData";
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
  const dates = useMemo(() => weekDates(startOfWeek(selected)), [selected]);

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

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title} accessibilityRole="header">
            Schedule
          </Text>
          {academicLine ? <Text style={styles.subtitle}>{academicLine}</Text> : null}
        </View>

        <WeekStrip
          dates={dates}
          selected={selected}
          now={now}
          hasLectures={(d) => (week[d.getDay()] ?? []).some((s) => !s.break)}
          onSelect={setSelected}
          onPrevWeek={() => setSelected((d) => addDays(d, -7))}
          onNextWeek={() => setSelected((d) => addDays(d, 7))}
          onToday={() => setSelected(new Date())}
        />

        <View style={styles.dayHeader}>
          <Text style={styles.dayTitle} accessibilityRole="header">
            {dayTitle}
            <Text style={styles.dayDate}>
              {"  "}
              {selected.toLocaleDateString("en-GB", { day: "numeric", month: "long" })}
            </Text>
          </Text>
          {summary ? <Text style={styles.daySummary}>{summary}</Text> : null}
        </View>

        {agenda.length ? (
          <View style={styles.agenda}>
            {agenda.map((item) =>
              item.break ? (
                <BreakRow key={item.id} item={item} />
              ) : (
                <LectureRow key={item.id} item={item} isToday={isToday} onPress={() => open(item)} />
              ),
            )}
          </View>
        ) : (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No lectures</Text>
            <Text style={styles.emptyText}>
              Nothing on the timetable for {isToday ? "today" : selected.toLocaleDateString("en-GB", { weekday: "long" })}.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
export default ScheduleScreen;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.light.colorSurface },
  scroll: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 32, gap: 18 },
  header: { gap: 2 },
  title: { fontFamily: "Poppins_700Bold", fontSize: 28, lineHeight: 38, color: c.light.colorTextPrimary },
  subtitle: { fontFamily: "Poppins_500Medium", fontSize: 14, color: c.light.colorTextSecondary },
  dayHeader: { gap: 2 },
  dayTitle: { fontFamily: "Poppins_700Bold", fontSize: 18, lineHeight: 26, color: c.light.colorTextPrimary },
  dayDate: { fontFamily: "Poppins_500Medium", fontSize: 14, color: c.light.colorTextMuted },
  daySummary: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.light.colorTextSecondary },
  agenda: { gap: 10 },
  empty: {
    alignItems: "center",
    gap: 4,
    paddingVertical: 32,
    paddingHorizontal: 24,
    borderRadius: 20,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: c.light.colorBorder,
    backgroundColor: "#ffffff",
  },
  emptyTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.light.colorTextPrimary },
  emptyText: { fontFamily: "Poppins_400Regular", fontSize: 13, textAlign: "center", color: c.light.colorTextMuted },
});
