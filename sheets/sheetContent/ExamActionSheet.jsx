import { CalendarLine } from "@/assets/icons/CalendarLine";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from "react-native";
import ActionSheet, { ScrollView, SheetManager } from "react-native-actions-sheet";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSheetScrollStyle } from "../../hooks/useSheetScrollStyle";
import { Download } from "../../assets/icons/Download";
import { Forward } from "../../assets/icons/Forward";
import { Scale } from "../../assets/icons/Scale";
import { Trophy } from "../../assets/icons/Trophy";
import { useSelector } from "react-redux";
import { downloadExamTimetable, downloadFormB } from "../../services/examPdf";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { getApiErrorMessage } from "../../utils/safe";
import { t } from "../../i18n/t";

/**
 * The exam's menu rows. `page` is the exam screen a row opens; `download`
 * makes a PDF on the phone from the API's data and opens the share sheet.
 * With `downloadsOnly` (the exam timetable screen's download button) only
 * the PDFs are offered.
 */
const actionsFor = ({ timetableReady, resultsReady, downloadsOnly, resit }) => {
  const downloads = [
    // Form B is for exams; a resit's papers come from the student's resits.
    ...(resit
      ? []
      : [{ label: t("Download Form B"), Icon: Download, download: "form-b", note: t("Your details and the courses you write, as a PDF") }]),
    {
      label: t("Download timetable PDF"),
      Icon: Download,
      download: "timetable",
      note: timetableReady
        ? resit
          ? t("Your resit papers with their date, time and hall")
          : t("Every paper with its date, time and hall")
        : t("Not published yet"),
      disabled: !timetableReady,
    },
  ];
  return downloadsOnly ? downloads : [...pages({ timetableReady, resultsReady, resit }), ...downloads];
};

const pages = ({ timetableReady, resultsReady, resit }) => [
  {
    label: resit ? t("Resit timetable") : t("Exam timetable"),
    Icon: CalendarLine,
    page: resit ? "resit-timetable" : "exam-timetable",
    note: timetableReady ? t("See dates, times and halls") : t("Not published yet"),
    disabled: !timetableReady,
  },
  { label: t("Grade scale"), Icon: Scale, page: "exam-grading", note: t("How marks turn into grades") },
  {
    label: t("Standings"),
    Icon: Trophy,
    page: "exam-standings",
    note: resultsReady ? t("Who came first, and your position") : t("Once results are out"),
    disabled: !resultsReady,
  },
];

/**
 * An exam's options, opened from its card's "⋯" button. The payload names the
 * exam (`examId`, `examName`), says whether its timetable (`timetableReady`)
 * and its results (`resultsReady`) are out, both true unless false, and may
 * ask for a `scheme` of "dark" to match the page it was opened from. With
 * `resit` the rows lead to the resit timetable and Form B is not offered.
 */
function ExamActionSheet(props) {
  return (
    <ThemeScope scheme={props?.payload?.scheme === "dark" ? "dark" : "light"}>
      <ExamActionSheetBody {...props} />
    </ThemeScope>
  );
}

function ExamActionSheetBody(props) {
  const router = useRouter();
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const examId = props?.payload?.examId;
  const examName = props?.payload?.examName;
  const resit = props?.payload?.resit === true;
  const student = useSelector((state) => state.auth.user);
  const [busy, setBusy] = useState(null);
  const insets = useSafeAreaInsets();
  const scrollStyle = useSheetScrollStyle(0);
  const actions = actionsFor({
    timetableReady: props?.payload?.timetableReady !== false,
    resultsReady: props?.payload?.resultsReady !== false,
    downloadsOnly: props?.payload?.downloadsOnly === true,
    resit,
  });
  const muted = c.scheme === "dark" ? c.textSecondary : c.textMuted;
  // Close the sheet first so it does not stay on top of the next screen.
  const openExamPage = async (section) => {
    if (!examId) return;
    try {
      await SheetManager.hide(props.sheetId);
    } catch {
      // The sheet may already be closed.
    }
    router.push(`/exam/${section}/${encodeURIComponent(examId)}`);
  };
  // Fetch, make the PDF, then close the sheet and open the share sheet.
  const download = async (kind) => {
    if (!examId || !student?.id || busy) return;
    setBusy(kind);
    try {
      if (kind === "form-b") await downloadFormB(student.id, examId);
      else await downloadExamTimetable(student.id, examId, student, { resit });
      await SheetManager.hide(props.sheetId).catch(() => {});
    } catch (error) {
      Alert.alert(
        t("Couldn't make the PDF"),
        error?.response || error?.isAxiosError ? getApiErrorMessage(error) : error?.message || t("Please try again."),
      );
    } finally {
      setBusy(null);
    }
  };
  return (
    <ActionSheet gestureEnabled containerStyle={styles.container} indicatorStyle={styles.handle} id={props.sheetId}>
      <ScrollView style={scrollStyle} contentContainerStyle={[styles.content, { paddingBottom: 24 + insets.bottom }]}>
        {examName ? (
          <Text style={styles.heading} numberOfLines={1} accessibilityRole="header">
            {examName}
          </Text>
        ) : null}
        <View accessibilityRole="menu">
          {actions.map(({ label, Icon, page, download: kind, note, disabled }, i) => (
            <Pressable
              key={label}
              disabled={disabled}
              onPress={disabled ? undefined : () => (kind ? download(kind) : openExamPage(page))}
              accessibilityRole="menuitem"
              accessibilityState={{ disabled: !!disabled, busy: busy === kind && !!kind }}
              accessibilityLabel={`${label}, ${note}`}
              style={({ pressed }) => [
                styles.row,
                // Dark text colours sit close together, so an unavailable row
                // is dimmed as a whole to read as unavailable.
                disabled && c.scheme === "dark" && styles.rowDisabledDark,
                pressed && !disabled && { backgroundColor: c.pressed },
              ]}
            >
              <View style={[styles.icon, disabled && styles.dim]}>
                <Icon width={22} height={22} color={disabled ? muted : c.textPrimary} />
              </View>
              <View style={[styles.text, i < actions.length - 1 && styles.divider]}>
                <View style={styles.textCol}>
                  <Text style={[styles.label, disabled && { color: muted }]}>{label}</Text>
                  <Text style={[styles.note, { color: muted }]}>{note}</Text>
                </View>
                {kind && busy === kind ? (
                  <ActivityIndicator size="small" color={c.primary} />
                ) : disabled ? null : (
                  <Forward width={16} height={16} color={muted} />
                )}
              </View>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </ActionSheet>
  );
}
export default ExamActionSheet;

const makeStyles = (c) =>
  StyleSheet.create({
    container: { height: "auto", borderTopLeftRadius: 20, borderTopRightRadius: 20, backgroundColor: c.sheet },
    // Only recoloured: the default handle is light grey, which glares on a dark sheet.
    handle: c.scheme === "dark" ? { backgroundColor: c.border } : undefined,
    content: { paddingTop: 12, paddingBottom: 24 },
    heading: {
      paddingHorizontal: 20,
      paddingBottom: 8,
      fontFamily: "Poppins_600SemiBold",
      fontSize: 15,
      color: c.scheme === "dark" ? c.textSecondary : c.textMuted,
    },
    row: { flexDirection: "row", alignItems: "center", gap: 14, paddingLeft: 20 },
    rowDisabledDark: { opacity: 0.5 },
    icon: { flexShrink: 0 },
    dim: { opacity: 0.7 },
    text: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 14, paddingRight: 20 },
    divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
    textCol: { flex: 1, gap: 2 },
    label: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.textPrimary },
    note: { fontFamily: "Poppins_500Medium", fontSize: 12 },
  });
