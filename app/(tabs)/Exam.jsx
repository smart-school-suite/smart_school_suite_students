import { useMemo, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import ExamOverviewCard from "../../components/exam/ExamOverviewCard";
import SectionHeader from "../../components/home/SectionHeader";
import { ExamListSkeleton, ExamScreenTabSkeleton } from "../../components/skeleton/ExamScreenSkeleton";
import FilterTab from "../../components/ui/FilterTab";
import { EmptyState, QueryError } from "../../components/ui/QueryState";
import SearchField from "../../components/ui/SearchField";
import { useGetAllExams } from "../../hooks/api/exam/useGetAllExams";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { useStatusBarFor } from "../../theme/useStatusBarFor";
import { searchExamGroups, toExamGroups, toExamTabs } from "../../utils/examData";
import { getAcademicLine } from "../../utils/student";
import { t as tr, tn } from "../../i18n/t";

function ExamScreen() {
  return (
    <ThemeScope>
      <ExamContent />
    </ThemeScope>
  );
}

function ExamContent() {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  useStatusBarFor(c);
  const user = useSelector((state) => state.auth.user);
  const academicLine = getAcademicLine(user);
  const { data, isLoading, isError, error, refetch, isRefetching } = useGetAllExams(user?.id);
  const groups = useMemo(() => toExamGroups(data?.data), [data]);
  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");
  const searching = query.trim().length > 0;
  const matches = useMemo(() => searchExamGroups(groups, query), [groups, query]);
  // The tabs stay put while searching; their counts say how many match.
  const tabs = useMemo(() => {
    const base = toExamTabs(groups);
    if (!searching) return base;
    const counts = toExamTabs(matches);
    return base.map((t) => ({ ...t, count: counts.find((m) => m.id === t.id)?.count ?? 0 }));
  }, [groups, matches, searching]);

  // A tab whose semester has gone (after a refresh) falls back to "All".
  const activeTab = tabs.some((t) => t.id === tab) ? tab : "all";
  const visible = activeTab === "all" ? matches : matches.filter((g) => g.semesterId === activeTab);
  const found = visible.reduce((sum, g) => sum + g.exams.length, 0);
  const inSemester = activeTab === "all" ? "" : tr(" in {0}", [tabs.find((tab) => tab.id === activeTab)?.label ?? tr("this semester")]);

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={c.textSecondary} colors={[c.primary]} />
        }
      >
        <View style={styles.header}>
          <Text style={styles.title} accessibilityRole="header">{tr("Exams")}</Text>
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
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.tabsScroller}
              contentContainerStyle={styles.tabs}
              accessibilityRole="tablist"
            >
              {tabs.map((t) => (
                <FilterTab key={t.id} label={t.label} count={t.count} selected={activeTab === t.id} onPress={() => setTab(t.id)} />
              ))}
            </ScrollView>

            <SearchField
              value={query}
              onChangeText={setQuery}
              placeholder={tr("Search exams, e.g. CA or resit")}
              accessibilityLabel={tr("Search exams")}
            />

            {searching && found ? (
              <Text style={styles.resultCount} accessibilityLiveRegion="polite">
                {tn(found, "{0} exam matches “{1}”{2}", "{0} exams match “{1}”{2}", [query.trim(), inSemester])}
              </Text>
            ) : null}

            {searching && !found ? (
              <EmptyState
                title={tr("No exams found")}
                message={tr("Nothing matches “{0}”{1}. Try an exam type like CA or resit, or a month like Dec.", [query.trim(), inSemester])}
              />
            ) : null}

            {visible.map((group) => (
              <View key={group.semesterId} style={styles.group}>
                <SectionHeader
                  title={group.semester}
                  caption={tn(group.exams.length, "{0} exam", "{0} exams")}
                />
                {group.exams.map((exam) => (
                  <ExamOverviewCard key={exam.exam_id} exam={exam} />
                ))}
              </View>
            ))}
          </>
        ) : (
          <EmptyState
            title={tr("No exams yet")}
            message={tr("Your exams will appear here once your school schedules them.")}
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
    resultCount: {
      fontFamily: "Poppins_500Medium",
      fontSize: 13,
      color: c.scheme === "dark" ? c.textSecondary : c.textMuted,
    },
    tabsScroller: { marginHorizontal: -20, flexGrow: 0 },
    tabs: { columnGap: 8, paddingHorizontal: 20 },
    group: { gap: 12 },
  });
