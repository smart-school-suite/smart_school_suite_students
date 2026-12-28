import { useLocalSearchParams, useRouter } from "expo-router";
import { Skeleton } from "moti/skeleton";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import Animated, { useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import { Back } from "../../assets/icons/Back";
import { CalendarLine } from "../../assets/icons/CalendarLine";
import { Download } from "../../assets/icons/Download";
import DateWheel from "../../components/schedule/DateWheel";
import { LectureRow } from "../../components/schedule/LectureRow";
import { EmptyState, QueryError } from "../../components/ui/QueryState";
import { useGetExamTimetable } from "../../hooks/api/exam/useGetExamTimetable";
import { useGetResitTimetable } from "../../hooks/api/exam/useGetResitTimetable";
import { useNow } from "../../hooks/useNow";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { useStatusBarFor } from "../../theme/useStatusBarFor";
import { examRangeLabel, examWindow, localDate, papersOn, toExamPapers } from "../../utils/examTimetable";
import { compareDay, formatClock, getDaySchedule } from "../../utils/schedule";
import { dateLocale, t, tn } from "../../i18n/t";

const addDays = (date, n) => {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
};

/** `date` kept within the exam's first and last day. */
const clampDay = (date, period) => {
  if (!period) return date;
  if (compareDay(date, period.firstDay) < 0) return new Date(period.firstDay);
  if (compareDay(date, period.lastDay) > 0) return new Date(period.lastDay);
  return date;
};

/**
 * An exam's (or, with `resit`, a resit's) timetable, laid out like the
 * Schedule: the curved date wheel over its days, the chosen day's papers on
 * a timeline, and live statuses (on now, up next, done) on exam days. The
 * download button makes Form B (exams only) or the timetable as a PDF.
 *
 * Exams: GET exam-timetable/student/{studentId}/exam/{examId}/timetable.
 * Resits: GET exam-timetable/student/{studentId}/resit/{resitExamId}/timetable,
 * only the papers the student resits. Both -> { exam, slots }.
 */
export default function ExamTimetablePage({ resit = false }) {
  return (
    <ThemeScope>
      <ExamTimetableContent resit={resit} />
    </ThemeScope>
  );
}

function TopBar({ onDownload, resit }) {
  const router = useRouter();
  const styles = useThemedStyles(makeStyles);
  const p = useColors();
  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace(resit ? "/Resit" : "/Exam");
  };
  return (
    <View style={styles.topBar}>
      <Pressable onPress={goBack} hitSlop={12} accessibilityRole="button" accessibilityLabel={t("Go back")} style={styles.iconButton}>
        <Back width={24} height={24} color={p.textPrimary} />
      </Pressable>
      {onDownload ? (
        <Pressable
          onPress={onDownload}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={resit ? t("Download the resit timetable as a PDF") : t("Download Form B or the timetable as a PDF")}
          style={({ pressed }) => [styles.download, pressed && styles.pressed]}
        >
          <Download width={18} height={18} color={p.scheme === "dark" ? p.primaryText : p.primary} />
          <Text style={styles.downloadText}>{t("PDF")}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function Title({ resit }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Text style={styles.title} accessibilityRole="header">
      {resit ? t("Resit timetable") : t("Exam timetable")}
    </Text>
  );
}

function Loading({ resit }) {
  const mode = useColors().scheme;
  return (
    <View style={{ gap: 16 }} accessibilityLabel={resit ? t("Loading the resit timetable") : t("Loading the exam timetable")}>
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

function ExamTimetableContent({ resit }) {
  const params = useLocalSearchParams();
  const examId = resit ? params.resitExamId : params.examId;
  const styles = useThemedStyles(makeStyles);
  const palette = useColors();
  useStatusBarFor(palette);
  const user = useSelector((state) => state.auth.user);
  // Only the query for this kind runs; the other has no id and stays idle.
  const examQuery = useGetExamTimetable(user?.id, resit ? null : examId);
  const resitQuery = useGetResitTimetable(user?.id, resit ? examId : null);
  const { data, isLoading, isError, error, refetch, isRefetching } = resit ? resitQuery : examQuery;
  const exam = data?.data?.exam ?? null;
  const papers = useMemo(() => toExamPapers(data?.data?.slots), [data]);
  const period = useMemo(() => examWindow(papers), [papers]);

  const openDownloads = () =>
    SheetManager.show("exam-action-sheet", {
      payload: {
        examId,
        examName: exam?.exam_name,
        timetableReady: papers.length > 0,
        downloadsOnly: true,
        resit,
        scheme: palette.scheme,
      },
    });

  if (exam && period) {
    return (
      <ExamTimetableView
        key={exam.exam_id ?? examId}
        exam={exam}
        resit={resit}
        papers={papers}
        period={period}
        refreshing={isRefetching}
        onRefresh={refetch}
        onDownload={openDownloads}
      />
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <View style={[styles.top, { flex: 1 }]}>
        <TopBar onDownload={examId && !isLoading && !resit ? openDownloads : undefined} resit={resit} />
        <Title resit={resit} />
        {isLoading || !user?.id ? (
          <Loading resit={resit} />
        ) : isError ? (
          <QueryError error={error} onRetry={refetch} />
        ) : (
          <EmptyState
            mascot="sad"
            title={t("Timetable not published yet")}
            message={
              resit
                ? t("Your resit papers will show here once your school publishes the resit timetable.")
                : t("Your exam papers will show here once your school publishes the timetable. You can still download your Form B.")
            }
          />
        )}
      </View>
    </SafeAreaView>
  );
}

function ExamTimetableView({ exam, resit, papers, period, refreshing, onRefresh, onDownload }) {
  const styles = useThemedStyles(makeStyles);
  const palette = useColors();
  const now = useNow(30000);
  const [selected, setSelected] = useState(() => {
    // Today during the exams; otherwise the first exam day still to come (or the last one).
    const next = papers.find((p) => compareDay(localDate(p.date), new Date()) >= 0);
    return clampDay(next ? localDate(next.date) : new Date(), period);
  });
  const hasPapers = useCallback((d) => papersOn(papers, d).length > 0, [papers]);
  const isToday = compareDay(selected, now) === 0;
  const examDaysIncludeToday = compareDay(now, period.firstDay) >= 0 && compareDay(now, period.lastDay) <= 0;
  const goToday = () => setSelected(clampDay(new Date(), period));

  const agenda = useMemo(() => getDaySchedule(papersOn(papers, selected), selected, now), [papers, selected, now]);
  const examDays = useMemo(() => [...new Set(papers.map((p) => p.date))], [papers]);
  const dayNumber = examDays.indexOf(papers.find((p) => compareDay(localDate(p.date), selected) === 0)?.date) + 1;
  const summary = [
    dayNumber ? (resit ? t("Resit day {0} of {1}", [dayNumber, examDays.length]) : t("Exam day {0} of {1}", [dayNumber, examDays.length])) : null,
    agenda.length ? tn(agenda.length, "{0} paper", "{0} papers") : null,
    agenda.length
      ? `${formatClock(agenda[0].start)} – ${formatClock(agenda[agenda.length - 1].end)}`.replace(/ (AM|PM)/g, " $1")
      : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const dayTitle = isToday
    ? t("Today")
    : compareDay(selected, addDays(now, 1)) === 0
      ? t("Tomorrow")
      : selected.toLocaleDateString(dateLocale(), { weekday: "long" });
  const weekday = selected.toLocaleDateString(dateLocale(), { weekday: "long" });
  const longDate = (d) => d.toLocaleDateString(dateLocale(), { day: "numeric", month: "long", year: "numeric" });
  // "First Semester Exam Timetable"; the semester only when the name lacks it.
  const name = exam.exam_name || (resit ? t("Resit") : t("Exam"));
  const subtitle = exam.semester && !name.toLowerCase().includes(String(exam.semester).toLowerCase()) ? `${name} · ${exam.semester}` : name;

  const listRef = useRef(null);
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });
  const dividerStyle = useAnimatedStyle(() => ({ opacity: Math.min(scrollY.value / 12, 1) }));
  const dayKey = selected.toDateString();
  useEffect(() => {
    listRef.current?.scrollTo({ y: 0, animated: false });
  }, [dayKey]);

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <View style={styles.top}>
        <TopBar onDownload={onDownload} resit={resit} />
        <View style={styles.header}>
          <Title resit={resit} />
          <View
            style={styles.rangePill}
            accessible
            accessibilityLabel={(resit ? t("The resits run from {0} to {1}", [longDate(period.firstDay), longDate(period.lastDay)]) : t("The exams run from {0} to {1}", [longDate(period.firstDay), longDate(period.lastDay)]))}
          >
            <CalendarLine width={16} height={16} color={palette.textPrimary} />
            <Text style={styles.rangeText} numberOfLines={1}>
              {examRangeLabel(period)}
            </Text>
          </View>
        </View>
        <Text style={styles.subtitle} numberOfLines={1}>{t("{0} Timetable", [subtitle])}</Text>

        <DateWheel
          selected={selected}
          onSelect={setSelected}
          now={now}
          hasLectures={hasPapers}
          minDate={period.firstDay}
          maxDate={period.lastDay}
        />

        <View style={styles.dayHeader}>
          <View style={styles.heading}>
            <Text style={styles.dayTitle} accessibilityRole="header" numberOfLines={1}>
              {dayTitle}
              <Text style={styles.dayDate}>
                {"  "}
                {selected.toLocaleDateString(dateLocale(), { day: "numeric", month: "long" })}
              </Text>
            </Text>
            {summary ? <Text style={styles.daySummary}>{summary}</Text> : null}
          </View>
          {!isToday && examDaysIncludeToday ? (
            <Pressable
              onPress={goToday}
              accessibilityRole="button"
              hitSlop={8}
              style={({ pressed }) => [styles.todayButton, pressed && styles.pressed]}
            >
              <Text style={styles.todayText}>{t("Today")}</Text>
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
            {agenda.map((item, i) => (
              <LectureRow key={item.id} item={item} index={i} isToday={isToday} showCredit personRole={t("Invigilator")} />
            ))}
          </View>
        ) : (
          <EmptyState
            mascot="happy"
            title={t("No papers {0}", [isToday ? "today" : `on ${weekday}`])}
            message={t("A day to revise. Pick a marked day to see its papers.")}
          />
        )}
      </Animated.ScrollView>
    </SafeAreaView>
  );
}

// The Schedule's styles, plus the back and download buttons.
const makeStyles = (c) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    top: { paddingHorizontal: 20, paddingTop: 10, gap: 16, backgroundColor: c.background },
    topBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: -8 },
    iconButton: { width: 36, height: 36, marginLeft: -6, alignItems: "center", justifyContent: "center", borderRadius: 18 },
    download: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingVertical: 8,
      paddingHorizontal: 14,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: c.border,
    },
    downloadText: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.scheme === "dark" ? c.primaryText : c.primary },
    divider: { height: 1, marginHorizontal: -20, backgroundColor: c.border },
    list: { flex: 1 },
    listContent: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 32 },
    header: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: -14 },
    heading: { flex: 1, minWidth: 0, gap: 2 },
    title: { flexShrink: 0, fontFamily: "Poppins_700Bold", fontSize: 28, lineHeight: 38, color: c.textPrimary },
    subtitle: { fontFamily: "Poppins_500Medium", fontSize: 14, color: c.textSecondary },
    rangePill: {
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
    rangeText: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.textPrimary },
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
