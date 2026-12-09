import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import CourseCard from "../../components/course/CourseCard";
import Pill from "../../components/home/Pill";
import SectionHeader from "../../components/home/SectionHeader";
import FilterTab from "../../components/ui/FilterTab";
import { colorPrimitives } from "../../constants/theme";
import { courseDetailsResponses, semestersResponse, studentCoursesResponse } from "../../mocks/courses";
import { semesterTimetableResponse } from "../../mocks/home";
import { toCourseGroups, toSemesterTabs } from "../../utils/courseData";
import { formatDuration } from "../../utils/schedule";
import { getAcademicLine } from "../../utils/student";

const c = colorPrimitives;

// Until the API is wired in, the mocks stand in for its responses.
const MOCK_GROUPS = toCourseGroups(studentCoursesResponse, courseDetailsResponses, semesterTimetableResponse);
const MOCK_TABS = toSemesterTabs(semestersResponse, MOCK_GROUPS);

function Summary({ courses, credits, minutes }) {
  const items = [
    { value: courses, label: courses === 1 ? "Course" : "Courses" },
    { value: credits, label: "Credits" },
    { value: minutes ? formatDuration(minutes) : "—", label: "Hours / week" },
  ];
  return (
    <View style={styles.summary}>
      {items.map((item, i) => (
        <View key={item.label} style={[styles.summaryItem, i > 0 && styles.summaryItemDivider]}>
          <Text style={styles.summaryValue}>{item.value}</Text>
          <Text style={styles.summaryLabel}>{item.label}</Text>
        </View>
      ))}
    </View>
  );
}

function CourseScreen({ groups = MOCK_GROUPS, tabs = MOCK_TABS }) {
  const user = useSelector((state) => state.auth.user);
  const academicLine = getAcademicLine(user);
  const [tab, setTab] = useState("all");

  const visible = useMemo(
    () => (tab === "all" ? groups : groups.filter((g) => g.semesterId === tab)),
    [groups, tab],
  );
  const totals = useMemo(() => {
    const courses = visible.flatMap((g) => g.courses);
    return {
      courses: courses.length,
      credits: courses.reduce((sum, co) => sum + co.credit, 0),
      minutes: courses.reduce((sum, co) => sum + co.weeklyMinutes, 0),
    };
  }, [visible]);

  const open = (course) => SheetManager.show("course-sheet", { payload: course });

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title} accessibilityRole="header">
            Courses
          </Text>
          {academicLine ? <Text style={styles.subtitle}>{academicLine}</Text> : null}
        </View>

        <Summary {...totals} />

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
              selected={tab === t.id}
              onPress={() => setTab(t.id)}
            />
          ))}
        </ScrollView>

        {visible.length ? (
          visible.map((group) => (
            <View key={group.semesterId} style={styles.group}>
              <SectionHeader
                title={group.semester}
                caption={`${group.courses.length} ${group.courses.length === 1 ? "course" : "courses"} · ${group.credits} credits`}
                right={
                  group.isCurrent ? (
                    <Pill label="In progress" live color={c.primary[700]} backgroundColor={c.primary[50]} />
                  ) : null
                }
              />
              {group.courses.map((course) => (
                <CourseCard key={course.id} course={course} onPress={() => open(course)} />
              ))}
            </View>
          ))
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
  summary: {
    flexDirection: "row",
    paddingVertical: 14,
    borderRadius: 20,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: c.light.colorBorder,
  },
  summaryItem: { flex: 1, alignItems: "center", gap: 2 },
  summaryItemDivider: { borderLeftWidth: 1, borderLeftColor: c.light.colorBorder },
  summaryValue: { fontFamily: "Poppins_700Bold", fontSize: 20, color: c.light.colorTextPrimary },
  summaryLabel: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.light.colorTextMuted },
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
