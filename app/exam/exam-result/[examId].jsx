import { useLocalSearchParams, useRouter } from "expo-router";
import { Skeleton } from "moti/skeleton";
import { useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import { Back } from "../../../assets/icons/Back";
import { CancelFilled } from "../../../assets/icons/CancelFilled";
import { CheckFilled } from "../../../assets/icons/CheckFilled";
import { Forward } from "../../../assets/icons/Forward";
import { InfoLine } from "../../../assets/icons/InfoLine";
import { Scale } from "../../../assets/icons/Scale";
import { Trophy } from "../../../assets/icons/Trophy";
import ExamIntro from "../../../components/exam/ExamIntro";
import { EmptyState, QueryError } from "../../../components/ui/QueryState";
import SearchField from "../../../components/ui/SearchField";
import SegmentedControl from "../../../components/ui/SegmentedControl";
import { useGetExamResults } from "../../../hooks/api/results/useGetExamResults";
import { ThemeScope, useColors, useThemedStyles } from "../../../theme/ThemeScope";
import { useStatusBarFor } from "../../../theme/useStatusBarFor";
import { filterCourses, formatGpa, formatNumber, toExamResult } from "../../../utils/examResult";
import { t, tn } from "../../../i18n/t";

function ExamResultScreen() {
  return (
    <ThemeScope>
      <ExamResultContent />
    </ThemeScope>
  );
}
export default ExamResultScreen;

function ExamResultContent() {
  const router = useRouter();
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  useStatusBarFor(c);
  const { examId } = useLocalSearchParams();
  const user = useSelector((state) => state.auth.user);
  const { data, isLoading, isError, error, refetch, isRefetching } = useGetExamResults(user?.id, examId);
  const view = useMemo(() => toExamResult(data?.data), [data]);
  const goBack = () => (router.canGoBack() ? router.back() : router.replace("/Exam"));
  const openGradeScale = () => router.push(`/exam/exam-grading/${encodeURIComponent(examId)}`);
  const openStandings = () => router.push(`/exam/exam-standings/${encodeURIComponent(examId)}`);

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={goBack} accessibilityRole="button" accessibilityLabel={t("Go back")} hitSlop={12} style={styles.back}>
          <Back width={22} height={22} color={c.textPrimary} />
        </Pressable>
        <Text style={styles.heading} accessibilityRole="header" numberOfLines={1}>{t("Exam results")}</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={c.textSecondary} colors={[c.primary]} />
        }
      >
        {isLoading || !user?.id ? (
          <ResultSkeleton />
        ) : isError ? (
          <QueryError error={error} onRetry={refetch} />
        ) : (
          <>
            <ExamIntro exam={view?.exam} />
            {!view ? (
              <EmptyState title={t("No results to show")} message={t("We couldn’t read the results for this exam. Pull down to try again.")} />
            ) : !view.released ? (
              <EmptyState
                title={t("Results not released yet")}
                message={t("Your school hasn’t published the results for this exam yet. Check back once they are out.")}
              />
            ) : !view.result || !view.courses.length ? (
              <EmptyState
                title={t("No results for you")}
                message={t("There are no scores recorded for you in this exam. If you sat it, ask your school’s exam office.")}
              />
            ) : (
              <>
                <Outcome result={view.result} />
                <Courses courses={view.courses} />
                <Pressable
                  onPress={openStandings}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.linkRow, pressed && { backgroundColor: c.pressed }]}
                >
                  <Trophy width={20} height={20} color={c.textPrimary} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.linkTitle}>{t("See the standings")}</Text>
                    <Text style={styles.linkNote}>{t("Who came first, and your position in the class")}</Text>
                  </View>
                  <Forward width={16} height={16} color={c.textSecondary} />
                </Pressable>
                <Pressable
                  onPress={openGradeScale}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.linkRow, pressed && { backgroundColor: c.pressed }]}
                >
                  <Scale width={20} height={20} color={c.textPrimary} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.linkTitle}>{t("See the grade scale")}</Text>
                    <Text style={styles.linkNote}>{t("How scores turn into grades for this exam")}</Text>
                  </View>
                  <Forward width={16} height={16} color={c.textSecondary} />
                </Pressable>
              </>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

/** Passed or failed, the GPA against the pass mark, and the totals. */
function Outcome({ result }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const tone = result.passed
    ? { color: c.successText, backgroundColor: c.successSoft, border: c.successBorder }
    : result.failed
      ? { color: c.dangerStrong, backgroundColor: c.dangerSoft, border: c.dangerBorder }
      : { color: c.textPrimary, backgroundColor: c.cardMuted, border: c.border };
  const Icon = result.failed ? CancelFilled : CheckFilled;
  const verdict = result.passed ? t("You passed") : result.failed ? t("You didn’t pass") : t("Result recorded");
  return (
    <View style={[styles.outcome, { borderColor: tone.border }]}>
      <View style={[styles.verdict, { backgroundColor: tone.backgroundColor }]}>
        <Icon width={22} height={22} color={tone.color} />
        <Text style={[styles.verdictText, { color: tone.color }]}>{verdict}</Text>
      </View>

      <View style={styles.gpaRow}>
        <View style={{ gap: 2 }}>
          <Text style={styles.statLabel}>{t("GPA")}</Text>
          <Text style={styles.gpa} accessibilityLabel={`GPA ${formatGpa(result.gpa)}`}>
            {formatGpa(result.gpa)}
          </Text>
        </View>
        {result.passingGpa != null ? (
          <View style={styles.passMark}>
            <Text style={styles.statLabel}>{t("Pass mark")}</Text>
            <Text style={styles.passMarkValue}>{`${formatGpa(result.passingGpa)} GPA`}</Text>
          </View>
        ) : null}
      </View>

      {result.failed && result.shortfall ? (
        <View style={styles.note}>
          <InfoLine width={16} height={16} color={c.textSecondary} />
          <Text style={styles.noteText}>
            {t("You were {0} GPA short of the pass mark.", [formatGpa(result.shortfall)])}
            {result.coursesFailed ? t(" Courses you failed go to resit.", []) : ""}
          </Text>
        </View>
      ) : result.coursesFailed ? (
        <View style={styles.note}>
          <InfoLine width={16} height={16} color={c.textSecondary} />
          <Text style={styles.noteText}>
            {tn(result.coursesFailed, "You passed overall, but {0} course goes to resit.", "You passed overall, but {0} courses go to resit.")}
          </Text>
        </View>
      ) : null}

      <View style={styles.stats}>
        <Stat
          label={t("Total score")}
          value={formatNumber(result.totalScore)}
          unit={result.maxTotalScore != null ? `/ ${formatNumber(result.maxTotalScore)}` : null}
        />
        <Stat label={t("Courses passed")} value={`${result.coursesPassed}`} unit={`of ${result.courses}`} />
        {result.credits != null ? <Stat label={t("Credits")} value={formatNumber(result.credits)} /> : null}
      </View>
    </View>
  );
}

function Stat({ label, value, unit }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel} numberOfLines={1}>
        {label}
      </Text>
      <Text style={styles.statValue} numberOfLines={1}>
        {value}
        {unit ? <Text style={styles.statUnit}>{` ${unit}`}</Text> : null}
      </Text>
    </View>
  );
}

/** Every course's score and grade, filterable by passed / resit and searchable. */
function Courses({ courses }) {
  const styles = useThemedStyles(makeStyles);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const passed = courses.filter((x) => x.passed).length;
  const resit = courses.filter((x) => x.resit).length;
  const shown = useMemo(() => filterCourses(courses, filter, query), [courses, filter, query]);
  const segments = [
    { id: "all", label: t("All"), count: courses.length },
    { id: "passed", label: t("Passed"), count: passed },
    ...(resit ? [{ id: "resit", label: t("Resit"), count: resit }] : []),
  ];

  return (
    <View style={styles.coursesBlock}>
      <Text style={styles.sectionTitle}>{t("Courses")}</Text>
      {segments.length > 2 || passed !== courses.length ? (
        <SegmentedControl accessibilityLabel={t("Show courses")} value={filter} onChange={setFilter} segments={segments} />
      ) : null}
      {courses.length > 4 ? (
        <SearchField value={query} onChangeText={setQuery} placeholder={t("Search by course title or code")} accessibilityLabel={t("Search courses")} />
      ) : null}
      {shown.length ? (
        <View>
          {shown.map((course, i) => (
            <CourseRow key={course.id} course={course} last={i === shown.length - 1} />
          ))}
        </View>
      ) : (
        <Text style={styles.noMatch}>
          {query.trim() ? t("No course matches “{0}”.", [query.trim()]) : t("No courses here.")}
        </Text>
      )}
    </View>
  );
}

function CourseRow({ course, last }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const tone = course.passed
    ? { color: c.successText, backgroundColor: c.successSoft, bar: c.success }
    : course.failed
      ? { color: c.dangerStrong, backgroundColor: c.dangerSoft, bar: c.scheme === "dark" ? c.danger : c.dangerStrong }
      : { color: c.textPrimary, backgroundColor: c.chip, bar: c.textSecondary };
  // A resat course shows the resit outcome; the exam's grade stays visible beside it.
  const status = course.resitApplied
    ? course.passed
      ? t("Passed at resit")
      : t("Failed resit")
    : course.resit
      ? t("Resit")
      : course.passed
        ? t("Pass")
        : null;
  const resitNote = course.resitApplied
    ? [
        course.resitScore != null ? t("Resit {0}", [formatNumber(course.resitScore)]) : t("Resit"),
        course.originalGrade ? t("exam grade {0}", [course.originalGrade]) : null,
      ]
        .filter(Boolean)
        .join(", ")
    : null;
  const meta = [course.code, course.credit != null ? tn(course.credit, "{0} credit", "{0} credits", [], formatNumber(course.credit)) : null, resitNote]
    .filter(Boolean)
    .join(" · ");
  return (
    <View
      style={[styles.row, !last && styles.divider]}
      accessible
      accessibilityLabel={[
        course.title,
        course.code,
        course.score != null ? t("score {0}{1}", [formatNumber(course.score), course.max ? t(" out of {0}", [formatNumber(course.max)]) : ""]) : null,
        t("grade {0}", [course.grade]),
        resitNote,
        course.points != null ? t("{0} grade points", [formatNumber(course.points)]) : null,
        status,
      ]
        .filter(Boolean)
        .join(", ")}
    >
      <View style={[styles.letter, { backgroundColor: tone.backgroundColor }]}>
        <Text style={[styles.letterText, { color: tone.color }]} numberOfLines={1} adjustsFontSizeToFit>
          {course.grade}
        </Text>
      </View>
      <View style={styles.rowBody}>
        <View style={styles.rowTop}>
          <Text style={styles.rowTitle} numberOfLines={2}>
            {course.title}
          </Text>
          <Text style={styles.rowScore}>
            {formatNumber(course.score)}
            {course.max ? <Text style={styles.rowScoreMax}>{` / ${formatNumber(course.max)}`}</Text> : null}
          </Text>
        </View>
        {course.share != null ? (
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${course.share * 100}%`, backgroundColor: tone.bar }]} />
          </View>
        ) : null}
        <View style={styles.rowBottom}>
          <Text style={styles.rowMeta} numberOfLines={1}>
            {meta}
          </Text>
          <View style={styles.rowStatus}>
            {course.points != null ? <Text style={styles.rowPoints}>{`${formatNumber(course.points)} GP`}</Text> : null}
            {status ? (
              <Text style={[styles.statusText, { color: (course.resitApplied ? !course.passed : course.resit) ? c.dangerStrong : c.successText }]}>{status}</Text>
            ) : null}
          </View>
        </View>
      </View>
    </View>
  );
}

function ResultSkeleton() {
  const mode = useColors().scheme;
  return (
    <View style={{ gap: 16 }}>
      <Skeleton colorMode={mode} width={80} height={24} radius={12} />
      <Skeleton colorMode={mode} width={"70%"} height={28} />
      <Skeleton colorMode={mode} width={"100%"} height={240} radius={20} />
      {[...Array(4)].map((_, i) => (
        <Skeleton key={i} colorMode={mode} width={"100%"} height={64} />
      ))}
    </View>
  );
}

const makeStyles = (c) => {
  const muted = c.scheme === "dark" ? c.textSecondary : c.textMuted;
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    header: { minHeight: 44, justifyContent: "center", marginHorizontal: 20, marginTop: 6 },
    back: { position: "absolute", left: 0, zIndex: 1, padding: 4, marginLeft: -4 },
    heading: {
      fontFamily: "Poppins_700Bold",
      fontSize: 20,
      lineHeight: 28,
      color: c.textPrimary,
      textAlign: "center",
      paddingHorizontal: 48,
    },
    scroll: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 40, gap: 20, flexGrow: 1 },

    outcome: { gap: 16, padding: 16, borderRadius: 20, borderWidth: 1, backgroundColor: c.card },
    verdict: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      alignSelf: "flex-start",
      paddingVertical: 8,
      paddingHorizontal: 14,
      borderRadius: 999,
    },
    verdictText: { fontFamily: "Poppins_700Bold", fontSize: 15 },
    gpaRow: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 12 },
    gpa: { fontFamily: "Poppins_700Bold", fontSize: 40, lineHeight: 48, color: c.textPrimary },
    passMark: { alignItems: "flex-end", gap: 2, paddingBottom: 6 },
    passMarkValue: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.textPrimary },
    note: { flexDirection: "row", gap: 8, padding: 12, borderRadius: 14, backgroundColor: c.cardMuted },
    noteText: { flex: 1, fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 19, color: c.textSecondary },
    stats: {
      flexDirection: "row",
      gap: 8,
      paddingTop: 14,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: c.border,
    },
    stat: { flex: 1, minWidth: 0, gap: 2 },
    statLabel: { fontFamily: "Poppins_500Medium", fontSize: 12, color: muted },
    statValue: { fontFamily: "Poppins_700Bold", fontSize: 17, color: c.textPrimary },
    statUnit: { fontFamily: "Poppins_500Medium", fontSize: 12, color: muted },

    coursesBlock: { gap: 12 },
    sectionTitle: { fontFamily: "Poppins_700Bold", fontSize: 18, lineHeight: 26, color: c.textPrimary },
    noMatch: { fontFamily: "Poppins_500Medium", fontSize: 13, color: muted, paddingVertical: 8 },
    row: { flexDirection: "row", gap: 14, paddingVertical: 14 },
    divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
    letter: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
    letterText: { fontFamily: "Poppins_700Bold", fontSize: 17, paddingHorizontal: 4 },
    rowBody: { flex: 1, minWidth: 0, gap: 6 },
    rowTop: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
    rowTitle: { flex: 1, fontFamily: "Poppins_600SemiBold", fontSize: 15, lineHeight: 21, color: c.textPrimary },
    rowScore: { fontFamily: "Poppins_700Bold", fontSize: 15, lineHeight: 21, color: c.textPrimary },
    rowScoreMax: { fontFamily: "Poppins_500Medium", fontSize: 12, color: muted },
    track: { height: 6, borderRadius: 3, overflow: "hidden", backgroundColor: c.chip },
    fill: { height: 6, borderRadius: 3 },
    rowBottom: { flexDirection: "row", alignItems: "center", gap: 8 },
    rowMeta: { flex: 1, fontFamily: "Poppins_500Medium", fontSize: 12, color: c.textSecondary },
    rowStatus: { flexDirection: "row", alignItems: "center", gap: 10 },
    rowPoints: { fontFamily: "Poppins_500Medium", fontSize: 12, color: muted },
    statusText: { fontFamily: "Poppins_600SemiBold", fontSize: 12 },

    linkRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      padding: 14,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
    },
    linkTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.textPrimary },
    linkNote: { fontFamily: "Poppins_400Regular", fontSize: 12, color: c.textSecondary },
  });
};
