import { useRouter } from "expo-router";
import { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { CalendarLine } from "../../assets/icons/CalendarLine";
import { Forward } from "../../assets/icons/Forward";
import { useGetAllExams } from "../../hooks/api/exam/useGetAllExams";
import { useNow } from "../../hooks/useNow";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { examDisplayName, examPeriod, toExamGroups } from "../../utils/examData";
import { timetablePath, upcomingResits } from "../../utils/examTimetable";
import { t } from "../../i18n/t";

/**
 * On the Resit tab: one row per resit whose timetable is out and not over
 * yet, opening that resit's timetable (only the papers the student writes).
 * Nothing shows when there is none.
 */
export default function ResitTimetableLinks({ studentId }) {
  const styles = useThemedStyles(makeStyles);
  const c = useColors();
  const router = useRouter();
  const now = useNow(60000);
  const { data } = useGetAllExams(studentId);
  const today = now.toDateString();
  const resits = useMemo(
    () => upcomingResits(toExamGroups(data?.data).flatMap((g) => g.exams), new Date(today)),
    [data, today],
  );
  if (!resits.length) return null;

  return (
    <View style={styles.list}>
      {resits.map((exam) => {
        const period = examPeriod(exam.start_date, exam.end_date);
        const name = examDisplayName(exam.exam_name);
        return (
          <Pressable
            key={exam.exam_id}
            onPress={() => router.push(timetablePath(exam.exam_id, true))}
            accessibilityRole="button"
            accessibilityLabel={t("Resit timetable, {0}{1}", [name, period ? `, ${period}` : ""])}
            style={({ pressed }) => [styles.card, pressed && { backgroundColor: c.pressed }]}
          >
            <View style={styles.icon}>
              <CalendarLine width={22} height={22} color={c.scheme === "dark" ? c.primaryText : c.primary} />
            </View>
            <View style={styles.text}>
              <Text style={styles.title} numberOfLines={1}>{t("Resit timetable")}</Text>
              <Text style={styles.caption} numberOfLines={1}>
                {[name, period].filter(Boolean).join(" · ")}
              </Text>
            </View>
            <Forward width={16} height={16} color={c.scheme === "dark" ? c.textSecondary : c.textMuted} />
          </Pressable>
        );
      })}
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    list: { gap: 10 },
    card: {
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
      padding: 14,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
    },
    icon: {
      width: 44,
      height: 44,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: c.primarySoft,
    },
    text: { flex: 1, minWidth: 0, gap: 2 },
    title: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.textPrimary },
    caption: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.scheme === "dark" ? c.textSecondary : c.textMuted },
  });
