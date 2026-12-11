import { CalendarLine } from "@/assets/icons/CalendarLine";
import { typograpyPrimitives } from "@/constants/typograpy";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import ActionSheet, { SheetManager } from "react-native-actions-sheet";
import { Download } from "../../assets/icons/Download";
import { Scale } from "../../assets/icons/Scale";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";

// The exam's quick actions. `page` is the exam screen it opens, if any.
const ACTIONS = [
  { label: "Download Timetable PDF", Icon: Download },
  { label: "Download Form B", Icon: Download },
  { label: "Exam Timetable", Icon: CalendarLine, page: "exam-timetable" },
  { label: "Exam Grade Scale", Icon: Scale, page: "exam-grading" },
];

/**
 * An exam's options, opened from its card. A `scheme` of "dark" in the
 * payload draws it dark, to match the page it was opened from.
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
  return (
    <ActionSheet gestureEnabled containerStyle={styles.container} indicatorStyle={styles.handle} id={props.sheetId}>
      <View style={styles.list}>
        {ACTIONS.map(({ label, Icon, page }, i) => (
          <Pressable key={label} style={styles.row} onPress={page ? () => openExamPage(page) : undefined}>
            <View>
              <Icon color={c.textPrimary} />
            </View>
            <View style={styles.labelCol}>
              <Text style={styles.label}>{label}</Text>
              {i < ACTIONS.length - 1 ? <View style={styles.divider} /> : null}
            </View>
          </Pressable>
        ))}
      </View>
    </ActionSheet>
  );
}
export default ExamActionSheet;

const makeStyles = (c) =>
  StyleSheet.create({
    container: { height: "auto", borderTopLeftRadius: 20, borderTopRightRadius: 20, backgroundColor: c.sheet },
    // Only recoloured: the default handle is light grey, which glares on a dark sheet.
    handle: c.scheme === "dark" ? { backgroundColor: c.border } : undefined,
    list: { paddingHorizontal: 20, paddingTop: 20 },
    row: { flexDirection: "row", alignItems: "flex-start", gap: 12, height: 50 },
    labelCol: { flexDirection: "column", gap: 12, width: "90%" },
    label: { fontFamily: "Poppins_500Medium", fontSize: typograpyPrimitives.md, color: c.textPrimary },
    divider: { width: "100%", height: 0.5, backgroundColor: c.border },
  });
