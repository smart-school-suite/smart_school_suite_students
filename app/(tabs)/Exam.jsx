import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import { ExamCard, ExamResultCard } from "../../components/card/Exam";
import SectionHeader from "../../components/home/SectionHeader";
import FilterTab from "../../components/ui/FilterTab";
import { colorPrimitives } from "../../constants/theme";
import { studentExamsResponse } from "../../mocks/exams";
import { toExamGroups, toExamTabs } from "../../utils/examData";
import { getAcademicLine } from "../../utils/student";

const c = colorPrimitives;

// Until the API is wired in, the mock stands in for its response.
const MOCK_GROUPS = toExamGroups(studentExamsResponse);

function ExamScreen({ groups = MOCK_GROUPS }) {
  const user = useSelector((state) => state.auth.user);
  const academicLine = getAcademicLine(user);
  const tabs = useMemo(() => toExamTabs(groups), [groups]);
  const [tab, setTab] = useState("all");
  const visible = tab === "all" ? groups : groups.filter((g) => g.semesterId === tab);

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title} accessibilityRole="header">
            Exams
          </Text>
          {academicLine ? <Text style={styles.subtitle}>{academicLine}</Text> : null}
        </View>

        {groups.length ? (
          <>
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
                  <View key={exam.exam_id} style={styles.examBlock}>
                    {exam.result_released ? (
                      <ExamResultCard
                        result_title={exam.result_message?.title}
                        result_message={exam.result_message?.body}
                        exam_id={exam.exam_id}
                      />
                    ) : null}
                    <ExamCard {...exam} />
                  </View>
                ))}
              </View>
            ))}
          </>
        ) : (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No exams yet</Text>
            <Text style={styles.emptyText}>Exams for your specialty and level will appear here once they are scheduled.</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
export default ExamScreen;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.light.colorSurface },
  scroll: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 32, gap: 16 },
  header: { gap: 2 },
  title: { fontFamily: "Poppins_700Bold", fontSize: 28, lineHeight: 38, color: c.light.colorTextPrimary },
  subtitle: { fontFamily: "Poppins_500Medium", fontSize: 14, color: c.light.colorTextSecondary },
  tabsScroller: { marginHorizontal: -20, flexGrow: 0 },
  tabs: { columnGap: 8, paddingHorizontal: 20 },
  group: { gap: 12 },
  examBlock: { gap: 8 },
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
