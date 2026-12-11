import { useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { Skeleton } from "moti/skeleton";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import Animated, { useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { CalendarLine } from "../../assets/icons/CalendarLine";
import DateWheel from "../../components/schedule/DateWheel";
import { BreakRow, FreeRow, LectureRow } from "../../components/schedule/LectureRow";
import { EmptyState, QueryError } from "../../components/ui/QueryState";
import { useSelector } from "react-redux";
import { useStudentTimetable } from "../../hooks/api/timetable/useStudentTimetable";
import { useNow } from "../../hooks/useNow";
import { atTime, compareDay, formatClock, getDaySchedule } from "../../utils/schedule";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { courseLectures, isLecture, toSchoolDays, toSemester, toWeekAgenda, withFreePeriods } from "../../utils/scheduleData";

const addDays = (date, n) => {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
};

/** Title shared by every state of the screen. */
function Title() {
  const styles = useThemedStyles(makeStyles);
  return (
    <Text style={styles.title} accessibilityRole="header">
      Schedule
    </Text>
  );
}

function Loading() {
  const mode = useColors().scheme;
  return (
    <View style={{ gap: 16 }} accessibilityLabel="Loading your timetable">
      <Skeleton colorMode={mode} width={180} height={14} />
      <View style={{ flexDirection: "row", gap: 8, justifyContent: "center" }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} colorMode={mode} width={50} height={74} radius={18} />
        ))}
      </View>
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} colorMode={mode} width="100%" height={110} radius={20} />
      ))}
    </View>
  );
}

/** While the screen is in front, the status bar text suits its background. */
function useStatusBarFor(palette) {
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle(palette.statusBar);
      return () => setStatusBarStyle("auto");
    }, [palette.statusBar]),
  );
}

/**
 * Schedule follows the student's dark mode choice (the first screen to), so
 * everything in it reads its colours from this scope.
 */
function ScheduleScreen() {
  return (
    <ThemeScope>
      <ScheduleContent />
    </ThemeScope>
  );
}

/**
 * GET semester-timetable/student/{studentId}/current -> the semester the
 * student follows and its weekly timetable. Shows loading, error and
 * "nothing yet" states around the schedule itself.
 */
function ScheduleContent() {
  const styles = useThemedStyles(makeStyles);
  const palette = useColors();
  useStatusBarFor(palette);
  const user = useSelector((state) => state.auth.user);
  const { data, isLoading, isError, error, refetch, isRefetching } = useStudentTimetable(user?.id);
  const payload = data?.data;
  const semester = useMemo(
    () => (payload?.school_semester ? toSemester(payload.school_semester) : null),
    [payload],
  );
  const week = useMemo(() => toWeekAgenda(payload?.timetable), [payload]);
  const schoolDays = useMemo(() => toSchoolDays(payload?.timetable), [payload]);

  if (semester) {
    return (
      <ScheduleView
        // A different semester starts the calendar afresh.
        key={payload.school_semester.id ?? "semester"}
        week={week}
        schoolDays={schoolDays}
        semester={semester}
        published={Boolean(payload.timetable)}
        refreshing={isRefetching}
        onRefresh={refetch}
      />
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <View style={[styles.top, { flex: 1 }]}>
        <Title />
        {isLoading || !user?.id ? (
          <Loading />
        ) : isError ? (
          <QueryError error={error} onRetry={refetch} />
        ) : (
          <EmptyState
            mascot="sad"
            title="No timetable yet"
            message="Your lectures will show here once your school sets up your semester."
          />
        )}
      </View>
    </SafeAreaView>
  );
}

function ScheduleView({ week, schoolDays = {}, semester, published, refreshing, onRefresh }) {
  const styles = useThemedStyles(makeStyles);
  const palette = useColors();
  const now = useNow(30000);
  // The timetable only runs during its semester, so the calendar does too.
  const [selected, setSelected] = useState(() => semester.clamp(new Date()));
  const goToday = () => setSelected(semester.clamp(new Date()));
  const hasLectures = useCallback(
    (d) => semester.contains(d) && (week[d.getDay()] ?? []).some(isLecture),
    [week, semester],
  );

  const isToday = compareDay(selected, now) === 0;

  // Lectures get a status (live / up next / done) for today; breaks and free
  // periods (gaps in the day, or free slots) sit between them, and free
  // periods fill the school day from its start to its end.
  const agenda = useMemo(() => {
    const daySlots = week[selected.getDay()] ?? [];
    const hours = schoolDays[selected.getDay()];
    const bounds = hours ? { start: atTime(selected, hours.start_time), end: atTime(selected, hours.end_time) } : null;
    const lectures = getDaySchedule(daySlots.filter(isLecture), selected, now);
    const others = daySlots
      .filter((s) => !isLecture(s))
      .map((s) => ({ ...s, start: atTime(selected, s.start_time), end: atTime(selected, s.end_time) }));
    return withFreePeriods([...lectures, ...others], bounds);
  }, [week, schoolDays, selected, now]);

  const lectures = agenda.filter(isLecture);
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
    SheetManager.show("lecture-sheet", {
      payload: { lecture, week: courseLectures(week, lecture.course_id), scheme: palette.scheme },
    });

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
          <Title />
          {/* When the semester runs. */}
          {range ? (
            <View
              style={styles.semesterPill}
              accessible
              accessibilityLabel={`${semester.name} runs from ${longDate(semester.start)} to ${longDate(semester.end)}`}
            >
              <CalendarLine width={16} height={16} color={palette.textPrimary} />
              <Text style={styles.semesterText} numberOfLines={1}>
                {range}
              </Text>
            </View>
          ) : null}
        </View>
        {/* Which semester's timetable this is. */}
        <Text style={styles.subtitle}>{semester.name} Timetable</Text>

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
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={palette.primary} />}
      >
        {agenda.length ? (
          <View style={styles.agenda} key={dayKey}>
            {agenda.map((item, i) =>
              item.break ? (
                <BreakRow key={item.id} item={item} index={i} now={now} isToday={isToday} />
              ) : item.free ? (
                <FreeRow key={item.id} item={item} index={i} now={now} isToday={isToday} />
              ) : (
                <LectureRow key={item.id} item={item} index={i} isToday={isToday} onPress={() => open(item)} />
              ),
            )}
          </View>
        ) : !published ? (
          <EmptyState
            mascot="sad"
            title="Timetable not published yet"
            message={`Your school hasn't published the ${semester.name} timetable. Check back soon.`}
          />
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

// Colours come from the theme scope.
const makeStyles = (c) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.background },
  top: { paddingHorizontal: 20, paddingTop: 10, gap: 16, backgroundColor: c.background },
  divider: { height: 1, marginHorizontal: -20, backgroundColor: c.border },
  list: { flex: 1 },
  listContent: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 32 },
  header: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: -14 },
  heading: { flex: 1, minWidth: 0, gap: 2 },
  title: { flexShrink: 0, fontFamily: "Poppins_700Bold", fontSize: 28, lineHeight: 38, color: c.textPrimary },
  subtitle: { fontFamily: "Poppins_500Medium", fontSize: 14, color: c.textSecondary },
  semesterPill: {
    flexShrink: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: c.scheme === "dark" ? c.card : c.surface,
  },
  pressed: { backgroundColor: c.pressed },
  semesterText: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.textPrimary },
  dayHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  dayTitle: { fontFamily: "Poppins_700Bold", fontSize: 18, lineHeight: 26, color: c.textPrimary },
  dayDate: { fontFamily: "Poppins_500Medium", fontSize: 14, color: c.textMuted },
  daySummary: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.textSecondary },
  todayButton: {
    flexShrink: 0,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: c.border,
  },
  todayText: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.scheme === "dark" ? c.primaryText : c.primary },
  agenda: { gap: 12 },
});
