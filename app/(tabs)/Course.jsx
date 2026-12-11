import { useMemo, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import CourseCard from "../../components/course/CourseCard";
import SectionHeader from "../../components/home/SectionHeader";
import { CourseListSkeleteon, CourseScreenTabsSkeleton } from "../../components/skeleton/CourseScreenSkeleton";
import FilterTab from "../../components/ui/FilterTab";
import { EmptyState, QueryError } from "../../components/ui/QueryState";
import { useStudentCourses } from "../../hooks/api/course/useStudentCourses";
import { fromSemesterCourses, toSemesterTabs } from "../../utils/courseData";
import { getAcademicLine } from "../../utils/student";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { useStatusBarFor } from "../../theme/useStatusBarFor";

/** Courses follow the student's dark mode choice. */
function CourseScreen() {
  return (
    <ThemeScope>
      <CourseContent />
    </ThemeScope>
  );
}

function CourseContent() {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  useStatusBarFor(c);
  const user = useSelector((state) => state.auth.user);
  const academicLine = getAcademicLine(user);
  const { semesters, coursesBySemester, isLoading, isError, error, refetch, isRefetching } = useStudentCourses(user?.id);
  const groups = useMemo(
    () => fromSemesterCourses(semesters, coursesBySemester, user),
    [semesters, coursesBySemester, user],
  );
  const tabs = useMemo(() => toSemesterTabs(semesters, groups), [semesters, groups]);
  const [tab, setTab] = useState("all");

  // A tab whose semester has gone (after a refresh) falls back to "All".
  const activeTab = tabs.some((t) => t.id === tab) ? tab : "all";
  const visible = activeTab === "all" ? groups : groups.filter((g) => g.semesterId === activeTab);
  const open = (course) => SheetManager.show("course-sheet", { payload: course });

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl
            refreshing={isRefetching && !isLoading}
            onRefresh={refetch}
            tintColor={c.primary}
            colors={[c.primary]}
            progressBackgroundColor={c.card}
          />}
      >
        <View style={styles.header}>
          <Text style={styles.title} accessibilityRole="header">
            Courses
          </Text>
          {academicLine ? <Text style={styles.subtitle}>{academicLine}</Text> : null}
        </View>

        {isLoading ? (
          <>
            <CourseScreenTabsSkeleton />
            <CourseListSkeleteon />
          </>
        ) : isError ? (
          <QueryError error={error} onRetry={refetch} />
        ) : groups.length ? (
          <>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.tabs}
              style={styles.tabsScroller}
              accessibilityRole="tablist"
            >
              {tabs.map((t) => (
                <FilterTab
                  key={t.id}
                  label={t.label}
                  count={t.count}
                  selected={activeTab === t.id}
                  onPress={() => setTab(t.id)}
                />
              ))}
            </ScrollView>

            {visible.map((group) => (
              <View key={group.semesterId} style={styles.group}>
                <SectionHeader
                  title={group.semester}
                  caption={`${group.courses.length} ${group.courses.length === 1 ? "course" : "courses"} · ${group.credits} credits`}
                />
                {group.courses.map((course) => (
                  <CourseCard key={course.id} course={course} onPress={() => open(course)} />
                ))}
              </View>
            ))}
          </>
        ) : (
          <EmptyState
            title="No courses yet"
            message="Your courses will appear here once your school sets them up."
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
export default CourseScreen;

const makeStyles = (c) =>
  StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.page },
  scroll: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 32, gap: 16 },
  header: { gap: 2 },
  title: { fontFamily: "Poppins_700Bold", fontSize: 28, lineHeight: 38, color: c.textPrimary },
  subtitle: { fontFamily: "Poppins_500Medium", fontSize: 14, color: c.textSecondary },
  tabsScroller: { marginHorizontal: -20, flexGrow: 0 },
  tabs: { columnGap: 8, paddingHorizontal: 20 },
  group: { gap: 12 },
  });
