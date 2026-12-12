import { StyleSheet, Text, View } from "react-native";
import { tagTone } from "../../theme/palette";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { examDisplayName, examKind } from "../../utils/examData";
import Pill from "../home/Pill";

/** The exam a result page is about: its kind, name, and specialty · level · semester. */
export default function ExamIntro({ exam }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  if (!exam?.name) return null;
  const kindBase = examKind(exam.name, exam.type);
  const kind = { ...kindBase, ...tagTone(kindBase, c) };
  const meta = [exam.specialty, exam.level, exam.semester].filter(Boolean).join(" · ");
  return (
    <View style={styles.intro}>
      <Pill label={kind.label} color={kind.color} backgroundColor={kind.backgroundColor} style={{ alignSelf: "flex-start" }} />
      <Text style={styles.examName}>{examDisplayName(exam.name)}</Text>
      {meta ? <Text style={styles.examMeta}>{meta}</Text> : null}
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    intro: { gap: 6 },
    examName: { fontFamily: "Poppins_700Bold", fontSize: 22, lineHeight: 30, color: c.textPrimary },
    examMeta: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.textSecondary },
  });
