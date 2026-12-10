import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import Animated, { useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { CalendarLine } from "../../assets/icons/CalendarLine";
import DateWheel from "../../components/schedule/DateWheel";
import { BreakRow, LectureRow } from "../../components/schedule/LectureRow";
import { EmptyState } from "../../components/ui/QueryState";
import { colorPrimitives } from "../../constants/theme";
import { useNow } from "../../hooks/useNow";
import { schoolSemesterResponse, semesterTimetableResponse } from "../../mocks/home";
import { atTime, compareDay, formatClock, getDaySchedule } from "../../utils/schedule";
import { courseLectures, toSemester, toWeekAgenda } from "../../utils/scheduleData";

const c = colorPrimitives;

// Until the API is wired in, the mocks stand in for its responses.
const MOCK_WEEK = toWeekAgenda(semesterTimetableResponse);
const MOCK_SEMESTER = toSemester(schoolSemesterResponse);

const addDays = (date, n) => {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
};

function ScheduleScreen({ week = MOCK_WEEK, semester = MOCK_SEMESTER }) {
  const now = useNow(30000);
  // The timetable only runs during its semester, so the calendar does too.
  const [selected, setSelected] = useState(() => semester.clamp(new Date()));
  const goToday = () => setSelected(semester.clamp(new Date()));
  const hasLectures = useCallback(
    (d) => semester.contains(d) && (week[d.getDay()] ?? []).some((s) => !s.break),
    [week, semester],
  );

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
  const weekNumber = semester.weekOf(selected);
  const summary = [
    weekNumber ? `Week ${weekNumber} of ${semester.weeks}` : null,
    lectures.length ? `${lectures.length} ${lectures.length === 1 ? "lecture" : "lectures"}` : null,
    // Non-breaking spaces keep "12:00 PM" on one line when the summary wraps.
    lectures.length
      ? `${formatClock(lectures[0].start)} – ${formatClock(lectures[lectures.length - 1].end)}`.replace(/ (AM|PM)/g, "\u00a0$1")
      : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const dayTitle = isToday
    ? "Today"
    : compareDay(selected, addDays(now, 1)) === 0
      ? "Tomorrow"
      : selected.toLocaleDateString("en-GB", { weekday: "long" });

  const open = (lecture) =>
    SheetManager.show("lecture-sheet", { payload: { lecture, week: courseLectures(week, lecture.course_id) } });

  const weekday = selected.toLocaleDateString("en-GB", { weekday: "long" });
  const longDate = (d) => d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  // The pill keeps the range short ("5 Dec – 5 Feb"); the month label under
  // the wheel already says the year.
  const shortDate = (d) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const range = semester.start ? `${shortDate(semester.start)} – ${shortDate(semester.end)}` : null;

  // Only the lecture list scrolls; a hairline appears under the pinned top
  // once lectures pass beneath it.
  const listRef = useRef(null);
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });
  const dividerStyle = useAnimatedStyle(() => ({ opacity: Math.min(scrollY.value / 12, 1) }));

  // A new day starts at the top of its list.
  const dayKey = selected.toDateString();
  useEffect(() => {
    listRef.current?.scrollTo({ y: 0, animated: false });
  }, [dayKey]);

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <View style={styles.top}>
        <View style={styles.header}>
          <Text style={styles.title} accessibilityRole="header">
            Schedule
          </Text>
          {/* When the semester runs. */}
          {range ? (
            <View
              style={styles.semesterPill}
              accessible
              accessibilityLabel={`${semester.name} runs from ${longDate(semester.start)} to ${longDate(semester.end)}`}
            >
              <CalendarLine width={16} height={16} color={c.light.colorTextPrimary} />
              <Text style={styles.semesterText} numberOfLines={1}>
                {range}
              </Text>
            </View>
          ) : null}
        </View>
        {/* Which semester's timetable this is. */}
        <Text style={styles.subtitle}>{semester.name}</Text>

        <DateWheel
          selected={selected}
          onSelect={setSelected}
          now={now}
          hasLectures={hasLectures}
          minDate={semester.start}
          maxDate={semester.end}
        />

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
          {!isToday && semester.contains(now) ? (
            <Pressable
              onPress={goToday}
              accessibilityRole="button"
              hitSlop={8}
              style={({ pressed }) => [styles.todayButton, pressed && styles.pressed]}
            >
              <Text style={styles.todayText}>Today</Text>
            </Pressable>
          ) : null}
        </View>
        <Animated.View style={[styles.divider, dividerStyle]} />
      </View>

      <Animated.ScrollView
        ref={listRef}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
      >
        {agenda.length ? (
          <View style={styles.agenda} key={dayKey}>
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
      </Animated.ScrollView>
    </SafeAreaView>
  );
}
export default ScheduleScreen;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#ffffff" },
  top: { paddingHorizontal: 20, paddingTop: 10, gap: 16, backgroundColor: "#ffffff" },
  divider: { height: 1, marginHorizontal: -20, backgroundColor: c.light.colorBorder },
  list: { flex: 1 },
  listContent: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 32 },
  header: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: -14 },
  heading: { flex: 1, minWidth: 0, gap: 2 },
  title: { flexShrink: 0, fontFamily: "Poppins_700Bold", fontSize: 28, lineHeight: 38, color: c.light.colorTextPrimary },
  subtitle: { fontFamily: "Poppins_500Medium", fontSize: 14, color: c.light.colorTextSecondary },
  semesterPill: {
    flexShrink: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: c.light.colorSurface,
  },
  pressed: { backgroundColor: c.primary[50] },
  semesterText: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.light.colorTextPrimary },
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
