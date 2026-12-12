import { useMemo, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import { CheckFilled } from "../../assets/icons/CheckFilled";
import { ClockLine } from "../../assets/icons/ClockLine";
import ExamOverviewCard from "../../components/exam/ExamOverviewCard";
import SectionHeader from "../../components/home/SectionHeader";
import { ExamListSkeleton, ExamScreenTabSkeleton } from "../../components/skeleton/ExamScreenSkeleton";
import FilterTab from "../../components/ui/FilterTab";
import { EmptyState, QueryError } from "../../components/ui/QueryState";
import { useGetAllExams } from "../../hooks/api/exam/useGetAllExams";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { examSummary, toExamGroups, toExamTabs } from "../../utils/examData";
import { getAcademicLine } from "../../utils/student";

/** A small status chip under the title: what the student most wants to know at a glance. */
function SummaryChip({ icon: Icon, label, color, backgroundColor }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={[styles.chip, { backgroundColor }]}>
      <Icon width={14} height={14} color={color} />
      <Text style={[styles.chipText, { color }]}>{label}</Text>
    </View>
  );
}

function ExamScreen() {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const user = useSelector((state) => state.auth.user);
  const academicLine = getAcademicLine(user);
  const { data, isLoading, isError, error, refetch, isRefetching } = useGetAllExams(user?.id);
  const groups = useMemo(() => toExamGroups(data?.data), [data]);
  const tabs = useMemo(() => toExamTabs(groups), [groups]);
  const summary = useMemo(() => examSummary(groups), [groups]);
  const [tab, setTab] = useState("all");
  const visible = tab === "all" ? groups : groups.filter((g) => g.semesterId === tab);
  const hasSummary = summary.resultsOut + summary.ongoing + summary.upcoming > 0;

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={c.textSecondary} colors={[c.primary]} />
        }
      >
        <View style={styles.header}>
          <Text style={styles.title} accessibilityRole="header">
            Exams
          </Text>
          {academicLine ? <Text style={styles.subtitle}>{academicLine}</Text> : null}
        </View>

        {isLoading || !user?.id ? (
          <>
            <ExamScreenTabSkeleton />
            <ExamListSkeleton />
          </>
        ) : isError ? (
          <QueryError error={error} onRetry={refetch} />
        ) : groups.length ? (
          <>
            {hasSummary ? (
              <View style={styles.summary} accessibilityRole="summary">
                {summary.resultsOut ? (
                  <SummaryChip
                    icon={CheckFilled}
                    label={`${summary.resultsOut} ${summary.resultsOut === 1 ? "result" : "results"} out`}
                    color={c.successText}
                    backgroundColor={c.successSoft}
                  />
                ) : null}
                {summary.ongoing ? (
                  <SummaryChip
                    icon={ClockLine}
                    label={`${summary.ongoing} ongoing`}
                    color={c.liveText}
                    backgroundColor={c.liveSoft}
                  />
                ) : null}
                {summary.upcoming ? (
                  <SummaryChip
                    icon={ClockLine}
                    label={`${summary.upcoming} upcoming`}
                    color={c.primaryText}
                    backgroundColor={c.primarySoft}
                  />
                ) : null}
              </View>
            ) : null}

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.tabsScroller}
              contentContainerStyle={styles.tabs}
              accessibilityRole="tablist"
            >
              {tabs.map((t) => (
                <FilterTab key={t.id} label={t.label} count={t.count} selected={tab === t.id} onPress={() => setTab(t.id)} />
              ))}
            </ScrollView>

            {visible.map((group) => (
              <View key={group.semesterId} style={styles.group}>
                <SectionHeader
                  title={group.semester}
                  caption={`${group.exams.length} ${group.exams.length === 1 ? "exam" : "exams"}`}
                />
                {group.exams.map((exam) => (
                  <ExamOverviewCard key={exam.exam_id} exam={exam} />
                ))}
              </View>
            ))}
          </>
        ) : (
          <EmptyState
            title="No exams yet"
            message="Your exams will appear here once your school schedules them."
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
export default ExamScreen;

const makeStyles = (c) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    scroll: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 32, gap: 16 },
    header: { gap: 2 },
    title: { fontFamily: "Poppins_700Bold", fontSize: 28, lineHeight: 38, color: c.textPrimary },
    subtitle: { fontFamily: "Poppins_500Medium", fontSize: 14, color: c.textSecondary },
    summary: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: -4 },
    chip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingVertical: 6,
      paddingHorizontal: 12,
      borderRadius: 999,
    },
    chipText: { fontFamily: "Poppins_600SemiBold", fontSize: 13 },
    tabsScroller: { marginHorizontal: -20, flexGrow: 0 },
    tabs: { columnGap: 8, paddingHorizontal: 20 },
    group: { gap: 12 },
  });
