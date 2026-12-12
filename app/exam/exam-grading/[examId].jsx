import { useLocalSearchParams, useRouter } from "expo-router";
import { Skeleton } from "moti/skeleton";
import { useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Back } from "../../../assets/icons/Back";
import { CancelFilled } from "../../../assets/icons/CancelFilled";
import { CheckFilled } from "../../../assets/icons/CheckFilled";
import { InfoLine } from "../../../assets/icons/InfoLine";
import Pill from "../../../components/home/Pill";
import { EmptyState, QueryError } from "../../../components/ui/QueryState";
import SearchField from "../../../components/ui/SearchField";
import { useGetExamGradeScale } from "../../../hooks/api/exam/useGetExamGradeScale";
import { tagTone } from "../../../theme/palette";
import { ThemeScope, useColors, useThemedStyles } from "../../../theme/ThemeScope";
import { useStatusBarFor } from "../../../theme/useStatusBarFor";
import { examDisplayName, examKind } from "../../../utils/examData";
import {
  formatPoints,
  formatScore,
  gradeScaleSummary,
  searchGradeRows,
  toGradeRows,
} from "../../../utils/gradeScale";

const NA = (v) => (typeof v === "string" && v.trim() && v.trim().toUpperCase() !== "N/A" ? v.trim() : null);

/** What failing means for this kind of exam, in a student's words. */
const failNote = (type) =>
  type === "ca"
    ? "A failing CA grade raises your chance of a resit, as CA counts towards your final mark."
    : type === "resit"
      ? "A failing grade here means the course is still not passed."
      : "A failing grade means you will resit the course.";

function ExamGradingScreen() {
  return (
    <ThemeScope>
      <ExamGradingContent />
    </ThemeScope>
  );
}
export default ExamGradingScreen;

function ExamGradingContent() {
  const router = useRouter();
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  useStatusBarFor(c);
  const { examId } = useLocalSearchParams();
  const { data, isLoading, isError, error, refetch, isRefetching } = useGetExamGradeScale(examId);
  const exam = data?.data?.exam ?? null;
  const rows = useMemo(() => toGradeRows(data?.data?.grade_scale), [data]);
  const summary = useMemo(() => gradeScaleSummary(rows), [rows]);
  const [query, setQuery] = useState("");
  const found = useMemo(() => searchGradeRows(rows, query), [rows, query]);
  const searching = query.trim().length > 0;

  const goBack = () => (router.canGoBack() ? router.back() : router.replace("/Exam"));

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={goBack} accessibilityRole="button" accessibilityLabel="Go back" hitSlop={12} style={styles.back}>
          <Back width={22} height={22} color={c.textPrimary} />
        </Pressable>
        <Text style={styles.heading} accessibilityRole="header" numberOfLines={1}>
          Grade scale
        </Text>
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
        {isLoading ? (
          <GradeScaleSkeleton />
        ) : isError ? (
          <QueryError error={error} onRetry={refetch} />
        ) : (
          <>
            {exam ? <ExamIntro exam={exam} /> : null}
            {rows.length === 0 ? (
              <EmptyState
                title="No grade scale yet"
                message="No grade scale has been set for this exam yet. Check back closer to the exam."
              />
            ) : (
              <>
                <Overview rows={rows} summary={summary} examType={exam?.exam_type} />

                <View style={styles.listHead}>
                  <Text style={styles.sectionTitle}>All grades</Text>
                  <SearchField
                    value={query}
                    onChangeText={setQuery}
                    placeholder="Find a grade or type a score"
                    accessibilityLabel="Search grades or type a score"
                  />
                  {found.score != null ? (
                    <ScoreAnswer score={found.score} row={found.rows[0]} summary={summary} />
                  ) : searching ? (
                    <Text style={styles.resultCount} accessibilityLiveRegion="polite">
                      {found.rows.length
                        ? `${found.rows.length} ${found.rows.length === 1 ? "grade matches" : "grades match"} “${query.trim()}”`
                        : `No grade matches “${query.trim()}”. Try a letter like B, a word like “good”, or a score.`}
                    </Text>
                  ) : null}
                </View>

                {found.rows.length ? (
                  <View style={styles.list}>
                    {found.rows.map((row, i) => (
                      <GradeRow
                        key={row.id}
                        row={row}
                        last={i === found.rows.length - 1}
                        highlight={found.score != null}
                      />
                    ))}
                  </View>
                ) : null}
              </>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

/** The exam the scale belongs to: name, kind and who sits it. */
function ExamIntro({ exam }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const kindBase = examKind(exam.exam_name, exam.exam_type);
  const kind = { ...kindBase, ...tagTone(kindBase, c) };
  const meta = [NA(exam.specialty_name), NA(exam.level_name), NA(exam.semester)].filter(Boolean).join(" · ");
  return (
    <View style={styles.intro}>
      <Pill label={kind.label} color={kind.color} backgroundColor={kind.backgroundColor} style={{ alignSelf: "flex-start" }} />
      <Text style={styles.examName}>{examDisplayName(exam.exam_name)}</Text>
      {meta ? <Text style={styles.examMeta}>{meta}</Text> : null}
    </View>
  );
}

/**
 * The scale at a glance: the pass mark, a bar of every grade across the
 * score range (green passes, red fails), and what failing means here.
 */
function Overview({ rows, summary, examType }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const span = Math.max(summary.highest - summary.lowest, 1);
  // Lowest grade on the left, like a ruler.
  const ascending = [...rows].reverse();
  // The bright red reads harshly beside green on white; dark keeps its own.
  const failColor = c.scheme === "dark" ? c.danger : c.dangerStrong;
  const markAt = summary.passMark != null ? ((summary.passMark - summary.lowest) / span) * 100 : null;
  return (
    <View style={styles.overview}>
      <View style={styles.overviewTop}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.overviewLabel}>Pass mark</Text>
          {summary.passMark != null ? (
            <Text style={styles.passMark}>
              {formatScore(summary.passMark)}
              <Text style={styles.passMarkOf}>{` / ${formatScore(summary.highest)}`}</Text>
            </Text>
          ) : (
            <Text style={styles.passMarkNone}>Not set</Text>
          )}
        </View>
        {summary.top ? (
          <View style={styles.topGrade}>
            <Text style={styles.overviewLabel}>Top grade</Text>
            <Text style={styles.topGradeValue}>
              {summary.top.grade}
              {summary.top.points != null ? <Text style={styles.topGradePoints}>{`  ${formatPoints(summary.top.points)} GP`}</Text> : null}
            </Text>
          </View>
        ) : null}
      </View>

      {summary.passMark != null ? (
        <Text style={styles.overviewHint}>
          {`Score ${formatScore(summary.passMark)} or more out of ${formatScore(summary.highest)} to pass.`}
        </Text>
      ) : null}

      <View
        accessible
        accessibilityLabel={`Grades from lowest to highest: ${ascending
          .map((r) => `${r.grade} ${formatScore(r.min)} to ${formatScore(r.max)}`)
          .join(", ")}`}
      >
        <View style={styles.bar}>
          {ascending.map((r) => (
            // A letter only shows where it fits; the list below names them all.
            <View
              key={r.id}
              style={[
                styles.segment,
                { flex: Math.max(r.max - r.min, span * 0.04) },
                { backgroundColor: r.passed ? c.success : r.failed ? failColor : c.border },
              ]}
            >
              {(r.max - r.min) / span >= 0.04 * Math.max(r.grade.length, 2) ? (
                <Text style={styles.segmentText} numberOfLines={1}>
                  {r.grade}
                </Text>
              ) : null}
            </View>
          ))}
        </View>
        <View style={styles.ruler}>
          <Text style={styles.rulerText}>{formatScore(summary.lowest)}</Text>
          {markAt != null ? (
            <Text style={[styles.rulerText, styles.rulerMark, { left: `${markAt}%` }]}>{`▲ ${formatScore(summary.passMark)}`}</Text>
          ) : null}
          <Text style={styles.rulerText}>{formatScore(summary.highest)}</Text>
        </View>
      </View>

      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: c.success }]} />
          <Text style={styles.legendText}>{`${summary.passingCount} passing ${summary.passingCount === 1 ? "grade" : "grades"}`}</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: failColor }]} />
          <Text style={styles.legendText}>{`${summary.failingCount} failing ${summary.failingCount === 1 ? "grade" : "grades"}`}</Text>
        </View>
      </View>

      <View style={styles.note}>
        <InfoLine width={16} height={16} color={c.textSecondary} />
        <Text style={styles.noteText}>{failNote(examType)}</Text>
      </View>
    </View>
  );
}

/** The answer to a typed score: which grade it earns. */
function ScoreAnswer({ score, row, summary }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  if (!row) {
    return (
      <Text style={styles.resultCount} accessibilityLiveRegion="polite">
        {`${formatScore(score)} is outside this scale, which runs from ${formatScore(summary.lowest)} to ${formatScore(summary.highest)}.`}
      </Text>
    );
  }
  const tone = row.passed ? c.successText : row.failed ? c.dangerStrong : c.textPrimary;
  return (
    <Text style={[styles.resultCount, { color: tone }]} accessibilityLiveRegion="polite">
      {`A score of ${formatScore(score)} earns ${row.grade}${row.determinant ? ` (${row.determinant})` : ""}${
        row.passed ? ", a pass." : row.failed ? ", a fail." : "."
      }`}
    </Text>
  );
}

/** One grade: its letter, what it means, the scores it covers and its points. */
function GradeRow({ row, last, highlight }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const tone = row.passed
    ? { color: c.successText, backgroundColor: c.successSoft }
    : row.failed
      ? { color: c.dangerStrong, backgroundColor: c.dangerSoft }
      : { color: c.textPrimary, backgroundColor: c.chip };
  const status = row.passed ? "Pass" : row.failed ? "Fail" : null;
  return (
    <View
      style={[styles.row, highlight && { backgroundColor: tone.backgroundColor }]}
      accessible
      accessibilityLabel={[
        `Grade ${row.grade}`,
        row.determinant,
        `${formatScore(row.min)} to ${formatScore(row.max)}`,
        row.points != null ? `${formatPoints(row.points)} grade points` : null,
        status,
      ]
        .filter(Boolean)
        .join(", ")}
    >
      <View style={[styles.letter, { backgroundColor: tone.backgroundColor }]}>
        <Text style={[styles.letterText, { color: tone.color }]} numberOfLines={1} adjustsFontSizeToFit>
          {row.grade}
        </Text>
      </View>
      <View style={[styles.rowBody, !last && styles.divider]}>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text style={styles.rowTitle} numberOfLines={1}>
            {row.determinant ?? `Grade ${row.grade}`}
          </Text>
          <Text style={styles.rowRange}>{`${formatScore(row.min)} – ${formatScore(row.max)} marks`}</Text>
        </View>
        <View style={styles.rowSide}>
          {row.points != null ? (
            <Text style={styles.rowPoints}>
              {formatPoints(row.points)}
              <Text style={styles.rowPointsUnit}> GP</Text>
            </Text>
          ) : null}
          {status ? (
            <View style={styles.status}>
              {row.passed ? (
                <CheckFilled width={14} height={14} color={tone.color} />
              ) : (
                <CancelFilled width={14} height={14} color={tone.color} />
              )}
              <Text style={[styles.statusText, { color: tone.color }]}>{status}</Text>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}

function GradeScaleSkeleton() {
  const mode = useColors().scheme;
  return (
    <View style={{ gap: 16 }}>
      <Skeleton colorMode={mode} width={80} height={24} radius={12} />
      <Skeleton colorMode={mode} width={"70%"} height={28} />
      <Skeleton colorMode={mode} width={"100%"} height={220} radius={20} />
      <Skeleton colorMode={mode} width={"100%"} height={48} radius={14} />
      {[...Array(4)].map((_, i) => (
        <Skeleton key={i} colorMode={mode} width={"100%"} height={56} />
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
    scroll: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 40, gap: 20 },
    intro: { gap: 6 },
    examName: { fontFamily: "Poppins_700Bold", fontSize: 22, lineHeight: 30, color: c.textPrimary },
    examMeta: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.textSecondary },

    overview: {
      gap: 14,
      padding: 16,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
    },
    overviewTop: { flexDirection: "row", alignItems: "flex-end", gap: 12 },
    overviewLabel: { fontFamily: "Poppins_500Medium", fontSize: 12, color: muted },
    passMark: { fontFamily: "Poppins_700Bold", fontSize: 34, lineHeight: 42, color: c.textPrimary },
    passMarkOf: { fontFamily: "Poppins_500Medium", fontSize: 16, color: muted },
    passMarkNone: { fontFamily: "Poppins_600SemiBold", fontSize: 18, color: c.textSecondary },
    topGrade: { alignItems: "flex-end", gap: 2 },
    topGradeValue: { fontFamily: "Poppins_700Bold", fontSize: 20, lineHeight: 28, color: c.textPrimary },
    topGradePoints: { fontFamily: "Poppins_500Medium", fontSize: 13, color: muted },
    overviewHint: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.textSecondary, marginTop: -6 },
    bar: { flexDirection: "row", gap: 2, height: 28, borderRadius: 8, overflow: "hidden" },
    segment: { alignItems: "center", justifyContent: "center", minWidth: 0 },
    segmentText: { fontFamily: "Poppins_600SemiBold", fontSize: 11, color: c.scheme === "dark" ? "#09090b" : "#ffffff" },
    ruler: { flexDirection: "row", justifyContent: "space-between", marginTop: 4, minHeight: 18 },
    rulerText: { fontFamily: "Poppins_500Medium", fontSize: 11, color: muted },
    rulerMark: {
      position: "absolute",
      width: 60,
      marginLeft: -30,
      textAlign: "center",
      fontFamily: "Poppins_600SemiBold",
      color: c.successText,
    },
    legend: { flexDirection: "row", flexWrap: "wrap", gap: 16 },
    legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
    legendDot: { width: 10, height: 10, borderRadius: 5 },
    legendText: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.textSecondary },
    note: {
      flexDirection: "row",
      gap: 8,
      padding: 12,
      borderRadius: 14,
      backgroundColor: c.cardMuted,
    },
    noteText: { flex: 1, fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 19, color: c.textSecondary },

    listHead: { gap: 12 },
    sectionTitle: { fontFamily: "Poppins_700Bold", fontSize: 18, lineHeight: 26, color: c.textPrimary },
    resultCount: { fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 19, color: muted },
    list: { marginTop: -8 },
    row: { flexDirection: "row", alignItems: "center", gap: 14, borderRadius: 14, paddingLeft: 4 },
    letter: { width: 48, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center" },
    letterText: { fontFamily: "Poppins_700Bold", fontSize: 18, paddingHorizontal: 4 },
    rowBody: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14, paddingRight: 4 },
    divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
    rowTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.textPrimary },
    rowRange: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.textSecondary },
    rowSide: { alignItems: "flex-end", gap: 2 },
    rowPoints: { fontFamily: "Poppins_700Bold", fontSize: 15, color: c.textPrimary },
    rowPointsUnit: { fontFamily: "Poppins_500Medium", fontSize: 12, color: muted },
    status: { flexDirection: "row", alignItems: "center", gap: 4 },
    statusText: { fontFamily: "Poppins_600SemiBold", fontSize: 12 },
  });
};
