import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import { Download } from "../../assets/icons/Download";
import CourseCard from "../../components/course/CourseCard";
import SectionHeader from "../../components/home/SectionHeader";
import { CourseListSkeleteon, CourseScreenTabsSkeleton } from "../../components/skeleton/CourseScreenSkeleton";
import FilterTab from "../../components/ui/FilterTab";
import { EmptyState, QueryError } from "../../components/ui/QueryState";
import SearchField from "../../components/ui/SearchField";
import { useStudentCourses } from "../../hooks/api/course/useStudentCourses";
import { useStudentTimetable } from "../../hooks/api/timetable/useStudentTimetable";
import { fromSemesterCourses, searchCourseGroups, toSemesterTabs } from "../../utils/courseData";
import { getAcademicLine } from "../../utils/student";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { useStatusBarFor } from "../../theme/useStatusBarFor";
import { t as tr, tn } from "../../i18n/t";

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
  const router = useRouter();
  const user = useSelector((state) => state.auth.user);
  const academicLine = getAcademicLine(user);
  const courses = useStudentCourses(user?.id);
  // Lecturers come from the timetable: the course list doesn't name them.
  // If the timetable fails, courses still show, just without lecturers.
  const timetable = useStudentTimetable(user?.id);
  const { semesters, coursesBySemester, isError, error } = courses;
  const isLoading = courses.isLoading || timetable.isLoading;
  const isRefetching = courses.isRefetching || timetable.isRefetching;
  const refetch = () => Promise.all([courses.refetch(), timetable.refetch()]);
  // Same shape the Schedule tab reads: data.timetable is { version, timetable: [days] }.
  const timetablePayload = timetable.data?.data?.timetable ?? null;
  const groups = useMemo(
    () => fromSemesterCourses(semesters, coursesBySemester, user, timetablePayload),
    [semesters, coursesBySemester, user, timetablePayload],
  );
  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");
  const searching = query.trim().length > 0;
  const matches = useMemo(() => searchCourseGroups(groups, query), [groups, query]);
  // The tabs stay put while searching; their counts say how many match.
  const tabs = useMemo(() => {
    const base = toSemesterTabs(semesters, groups);
    if (!searching) return base;
    const counts = toSemesterTabs(semesters, matches);
    return base.map((t) => ({ ...t, count: counts.find((m) => m.id === t.id)?.count ?? 0 }));
  }, [semesters, groups, matches, searching]);

  // A tab whose semester has gone (after a refresh) falls back to "All".
  const activeTab = tabs.some((t) => t.id === tab) ? tab : "all";
  const visible = activeTab === "all" ? matches : matches.filter((g) => g.semesterId === activeTab);
  const found = visible.reduce((sum, g) => sum + g.courses.length, 0);
  const inSemester = activeTab === "all" ? "" : tr(" in {0}", [tabs.find((tab) => tab.id === activeTab)?.label ?? tr("this semester")]);
  const open = (course) => SheetManager.show("course-sheet", { payload: course });

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={<RefreshControl
            refreshing={isRefetching && !isLoading}
            onRefresh={refetch}
            tintColor={c.primary}
            colors={[c.primary]}
            progressBackgroundColor={c.card}
          />}
      >
        <View style={styles.header}>
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <Text style={styles.title} accessibilityRole="header">{tr("Courses")}</Text>
            {academicLine ? <Text style={styles.subtitle}>{academicLine}</Text> : null}
          </View>
          {/* Always here, also when the courses can't load: these files need no connection. */}
          <Pressable
            onPress={() => router.push("/downloads")}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={tr("Downloads")}
            style={({ pressed }) => [styles.downloads, pressed && { opacity: 0.7 }]}
          >
            <Download width={22} height={22} color={c.accentIcon} />
          </Pressable>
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

            <SearchField
              value={query}
              onChangeText={setQuery}
              placeholder={tr("Search by course, code or lecturer")}
              accessibilityLabel={tr("Search courses")}
            />

            {searching && found ? (
              <Text style={styles.resultCount} accessibilityLiveRegion="polite">
                {tn(found, "{0} course matches “{1}”{2}", "{0} courses match “{1}”{2}", [query.trim(), inSemester])}
              </Text>
            ) : null}

            {searching && !found ? (
              <EmptyState
                title={tr("No courses found")}
                message={tr("Nothing matches “{0}”{1}. Try a course code like {2} or a lecturer’s name.", [query.trim(), inSemester, groups[0]?.courses[0]?.code || "SWE201"])}
              />
            ) : null}

            {visible.map((group) => (
              <View key={group.semesterId} style={styles.group}>
                <SectionHeader
                  title={group.semester}
                  caption={tn(group.courses.length, "{0} course · {1} credits", "{0} courses · {1} credits", [group.credits])}
                />
                {group.courses.map((course) => (
                  <CourseCard key={course.id} course={course} onPress={() => open(course)} />
                ))}
              </View>
            ))}
          </>
        ) : (
          <EmptyState
            title={tr("No courses yet")}
            message={tr("Your courses will appear here once your school sets them up.")}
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
  header: { flexDirection: "row", alignItems: "center", gap: 16 },
  downloads: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.card,
  },
  title: { fontFamily: "Poppins_700Bold", fontSize: 28, lineHeight: 38, color: c.textPrimary },
  subtitle: { fontFamily: "Poppins_500Medium", fontSize: 14, color: c.textSecondary },
  tabsScroller: { marginHorizontal: -20, flexGrow: 0 },
  tabs: { columnGap: 8, paddingHorizontal: 20 },
  group: { gap: 12 },
  resultCount: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.textSecondary, marginBottom: -4 },
  });
