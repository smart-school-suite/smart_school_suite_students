import { useMemo, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import CourseCard from "../../components/course/CourseCard";
import SectionHeader from "../../components/home/SectionHeader";
import { CourseListSkeleteon, CourseScreenTabsSkeleton } from "../../components/skeleton/CourseScreenSkeleton";
import FilterTab from "../../components/ui/FilterTab";
import { QueryError } from "../../components/ui/QueryState";
import { colorPrimitives } from "../../constants/theme";
import { useStudentCourses } from "../../hooks/api/course/useStudentCourses";
import { fromSemesterCourses, toSemesterTabs } from "../../utils/courseData";
import { getAcademicLine } from "../../utils/student";

const c = colorPrimitives;

function CourseScreen() {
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
        refreshControl={<RefreshControl refreshing={isRefetching && !isLoading} onRefresh={refetch} tintColor={c.light.colorPrimary} />}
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
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No courses yet</Text>
            <Text style={styles.emptyText}>
              Courses for your specialty and level will appear here once they are set up.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
export default CourseScreen;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.light.colorSurface },
  scroll: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 32, gap: 16 },
  header: { gap: 2 },
  title: { fontFamily: "Poppins_700Bold", fontSize: 28, lineHeight: 38, color: c.light.colorTextPrimary },
  subtitle: { fontFamily: "Poppins_500Medium", fontSize: 14, color: c.light.colorTextSecondary },
  tabsScroller: { marginHorizontal: -20, flexGrow: 0 },
  tabs: { columnGap: 8, paddingHorizontal: 20 },
  group: { gap: 12 },
  empty: {
    alignItems: "center",
    gap: 4,
    paddingVertical: 28,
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
