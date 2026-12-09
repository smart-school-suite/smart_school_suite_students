import { useRouter } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import ActionSheet, { ScrollView, SheetManager } from "react-native-actions-sheet";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CalendarLine } from "../../assets/icons/CalendarLine";
import { ClockLine } from "../../assets/icons/ClockLine";
import { ExamScoreLine } from "../../assets/icons/ExamScoreLine";
import { Level } from "../../assets/icons/Level";
import { Scale } from "../../assets/icons/Scale";
import { examStatus } from "../../components/card/Exam";
import Pill from "../../components/home/Pill";
import { colorPrimitives } from "../../constants/theme";
import { examDisplayName, examKind } from "../../utils/examData";
import { formatDate } from "../../utils/functions";
import { fromDateKey } from "../../utils/schedule";

const c = colorPrimitives;

/** Whole days from start to end, both included ("12 days"). */
const examLength = (start, end) => {
  const a = fromDateKey(start);
  const b = fromDateKey(end);
  if (!a || !b || b < a) return null;
  const days = Math.round((b - a) / 86400000) + 1;
  return `${days} ${days === 1 ? "day" : "days"}`;
};

function DetailRow({ icon, label, value, valueColor }) {
  return (
    <View style={styles.detailRow}>
      <View style={styles.detailIcon}>{icon}</View>
      <View style={{ flexShrink: 1 }}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={[styles.detailValue, valueColor && { color: valueColor }]}>{value}</Text>
      </View>
    </View>
  );
}

/**
 * Exam details drawer. Opened from an exam card with
 * SheetManager.show("exam-sheet", { payload: { exam } }), where `exam` is an
 * item of /exams/student/{id}/exams-all. The older camelCase payload
 * (examId, examName...) still works.
 */
function ExamSheet(props) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const p = props?.payload ?? {};
  const exam = p.exam ?? {
    exam_id: p.examId,
    exam_name: p.examName,
    specialty_name: p.specialtyName,
    level_name: p.levelName,
    description: p.description,
    start_date: p.startDate,
    end_date: p.endDate,
  };
  const examId = exam.exam_id;
  const status = examStatus(exam.start_date, exam.end_date);
  const kind = examKind(exam.exam_name, exam.exam_kind);
  const subtitle = [exam.specialty_name, exam.level_name].filter(Boolean).join(" · ");
  const length = examLength(exam.start_date, exam.end_date);
  // Older payloads do not say; let the timetable screen decide then.
  const timetableReady = exam.timetable_created !== false;
  const resultsOut = exam.result_released === true;

  // Close the drawer first so it does not stay on top of the next screen.
  const openExamPage = async (section) => {
    if (!examId) return;
    try {
      await SheetManager.hide(props.sheetId);
    } catch {
      // The sheet may already be closed.
    }
    router.push(`/exam/${section}/${encodeURIComponent(examId)}`);
  };

  const iconColor = c.primary[700];

  return (
    <ActionSheet id={props.sheetId} gestureEnabled indicatorStyle={styles.handle} containerStyle={styles.container}>
      <ScrollView style={{ maxHeight: 640 }}>
        <View style={styles.content}>
          <View style={styles.tags}>
            <Pill label={kind.label} color={kind.color} backgroundColor={kind.backgroundColor} />
            {status ? (
              <View style={[styles.pill, { backgroundColor: status.backgroundColor }]}>
                <ClockLine width={14} height={14} color={status.color} />
                <Text style={[styles.pillText, { color: status.color }]}>{status.label}</Text>
              </View>
            ) : null}
          </View>

          <View style={{ gap: 4 }}>
            <Text style={styles.title} accessibilityRole="header">
              {examDisplayName(exam.exam_name)}
            </Text>
            {subtitle ? (
              <View style={styles.inline}>
                <Level width={16} height={16} color={c.light.colorTextSecondary} />
                <Text style={styles.subtitle}>{subtitle}</Text>
              </View>
            ) : null}
          </View>

          {exam.description ? (
            <Text style={styles.description} selectable>
              {exam.description}
            </Text>
          ) : null}

          <View style={styles.details}>
            <DetailRow
              icon={<CalendarLine width={18} height={18} color={iconColor} />}
              label={length ? `Exam period · ${length}` : "Exam period"}
              value={`${formatDate(exam.start_date, true)} – ${formatDate(exam.end_date, true)}`}
            />
            <DetailRow
              icon={<CalendarLine width={18} height={18} color={iconColor} />}
              label="Timetable"
              value={timetableReady ? "Published" : "Not published yet"}
              valueColor={timetableReady ? "#1f7a1f" : c.light.colorTextMuted}
            />
            <DetailRow
              icon={<ExamScoreLine width={18} height={18} color={iconColor} />}
              label="Results"
              value={resultsOut ? "Released" : "Not released yet"}
              valueColor={resultsOut ? "#1f7a1f" : c.light.colorTextMuted}
            />
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <TouchableOpacity
          style={[styles.primaryBtn, !timetableReady && styles.btnDisabled]}
          disabled={!timetableReady}
          accessibilityRole="button"
          accessibilityState={{ disabled: !timetableReady }}
          onPress={() => openExamPage("exam-timetable")}
        >
          <Text style={styles.primaryText}>{timetableReady ? "View timetable" : "Timetable not published yet"}</Text>
        </TouchableOpacity>
        <View style={styles.row}>
          <TouchableOpacity style={styles.secondaryBtn} accessibilityRole="button" onPress={() => openExamPage("exam-grading")}>
            <Scale width={18} height={18} color={c.primary[700]} />
            <Text style={styles.secondaryText}>Grade scale</Text>
          </TouchableOpacity>
          {resultsOut ? (
            <TouchableOpacity style={styles.secondaryBtn} accessibilityRole="button" onPress={() => openExamPage("exam-result")}>
              <ExamScoreLine width={18} height={18} color={c.primary[700]} />
              <Text style={styles.secondaryText}>View results</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </ActionSheet>
  );
}
export default ExamSheet;

const styles = StyleSheet.create({
  tags: { flexDirection: "row", alignItems: "center", gap: 8 },
  container: { borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: "#ffffff" },
  handle: { width: 44, height: 5, backgroundColor: c.light.colorBorder, marginTop: 10 },
  content: { paddingHorizontal: 20, paddingTop: 12, gap: 14 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 999,
  },
  pillText: { fontFamily: "Poppins_600SemiBold", fontSize: 12, lineHeight: 16 },
  title: { fontFamily: "Poppins_700Bold", fontSize: 21, lineHeight: 29, color: c.light.colorTextPrimary },
  inline: { flexDirection: "row", alignItems: "center", gap: 6 },
  subtitle: { fontFamily: "Poppins_500Medium", fontSize: 14, color: c.light.colorTextSecondary, flexShrink: 1 },
  description: { fontFamily: "Poppins_400Regular", fontSize: 15, lineHeight: 24, color: c.light.colorTextSecondary },
  details: {
    gap: 12,
    padding: 14,
    borderRadius: 16,
    backgroundColor: c.light.colorSurface,
    borderWidth: 1,
    borderColor: c.light.colorBorder,
  },
  detailRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  detailIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: c.primary[50],
    alignItems: "center",
    justifyContent: "center",
  },
  detailLabel: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.light.colorTextMuted },
  detailValue: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.light.colorTextPrimary },
  footer: { paddingHorizontal: 20, paddingTop: 12, gap: 10 },
  primaryBtn: {
    height: 52,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.light.colorPrimary,
  },
  btnDisabled: { backgroundColor: c.primary[200] },
  primaryText: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: "#ffffff" },
  row: { flexDirection: "row", gap: 10 },
  secondaryBtn: {
    flex: 1,
    height: 48,
    borderRadius: 999,
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: c.primary[200],
    backgroundColor: c.primary[50],
  },
  secondaryText: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.primary[700] },
});
