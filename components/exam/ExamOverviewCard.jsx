import { useRouter } from "expo-router";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import { CalendarLine } from "../../assets/icons/CalendarLine";
import { CheckFilled } from "../../assets/icons/CheckFilled";
import { ClockLine } from "../../assets/icons/ClockLine";
import { ExamScoreLine } from "../../assets/icons/ExamScoreLine";
import { Forward } from "../../assets/icons/Forward";
import { Level } from "../../assets/icons/Level";
import { Option } from "../../assets/icons/Option";
import { softTone, tagTone } from "../../theme/palette";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { examDays, examDisplayName, examKind, examPeriod } from "../../utils/examData";
import Pill from "../home/Pill";
import { examStatus } from "../card/Exam";
import { t } from "../../i18n/t";

/**
 * One exam on the Exams screen, built around what a student comes here to do.
 * Whether its results are out shows as a pill beside the exam's other tags,
 * and once they are, "View results" is the card's one button. Everything
 * else (timetable, grade scale, Form B) lives in the "⋯" menu. Tapping the
 * rest of the card opens the exam's details.
 */
export default function ExamOverviewCard({ exam }) {
  const router = useRouter();
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const name = examDisplayName(exam.exam_name);
  const kindBase = examKind(exam.exam_name, exam.exam_kind);
  const kind = { ...kindBase, ...tagTone(kindBase, c) };
  const rawStatus = examStatus(exam.start_date, exam.end_date);
  const status = rawStatus ? { ...rawStatus, ...softTone(rawStatus.color, rawStatus.backgroundColor, c) } : null;
  const subtitle = [exam.specialty_name, exam.level_name].filter(Boolean).join(" · ");
  const period = examPeriod(exam.start_date, exam.end_date);
  const days = examDays(exam.start_date, exam.end_date);
  const resultsOut = exam.result_released === true;
  const id = encodeURIComponent(exam.exam_id);
  const go = (section) => router.push(`/exam/${section}/${id}`);
  const mutedText = c.scheme === "dark" ? c.textSecondary : c.textMuted;
  const openDetails = () => SheetManager.show("exam-sheet", { payload: { exam, scheme: c.scheme } });
  const openMenu = () =>
    SheetManager.show("exam-action-sheet", {
      payload: {
        examId: exam.exam_id,
        examName: name,
        timetableReady: exam.timetable_created !== false,
        resultsReady: resultsOut,
        resit: kindBase.id === "resit",
        scheme: c.scheme,
      },
    });

  return (
    <View style={styles.card}>
      <Pressable
        onPress={openDetails}
        // A nested <button> is invalid on web; the menu and results are buttons.
        accessibilityRole={Platform.OS === "web" ? undefined : "button"}
        accessibilityHint={t("Shows the exam details")}
        style={({ pressed }) => [styles.body, pressed && { opacity: 0.85 }]}
      >
        <View style={styles.top}>
          <View style={styles.tags}>
            <Pill label={kind.label} color={kind.color} backgroundColor={kind.backgroundColor} />
            {status ? (
              <Pill
                label={status.label}
                color={status.color}
                backgroundColor={status.backgroundColor}
                icon={<ClockLine width={14} height={14} color={status.color} />}
              />
            ) : null}
            {resultsOut ? (
              <Pill
                label={t("Results out")}
                color={c.successText}
                backgroundColor={c.successSoft}
                icon={<CheckFilled width={14} height={14} color={c.successText} />}
              />
            ) : null}
          </View>
          <Pressable
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t("Options for {0}", [name])}
            style={({ pressed }) => [styles.menuBtn, pressed && { backgroundColor: c.pressed }]}
            onPress={openMenu}
          >
            <Option width={22} height={22} color={c.textSecondary} />
          </Pressable>
        </View>

        <View style={{ gap: 4 }}>
          <Text style={styles.title} numberOfLines={2}>
            {name}
          </Text>
          {subtitle ? (
            <View style={styles.inline}>
              <Level width={16} height={16} color={c.textSecondary} />
              <Text style={styles.subtitle} numberOfLines={1}>
                {subtitle}
              </Text>
            </View>
          ) : null}
        </View>

        {period ? (
          <View style={styles.inline}>
            <CalendarLine width={16} height={16} color={c.textSecondary} />
            <Text style={styles.period} numberOfLines={1}>
              {period}
              {days ? <Text style={styles.days}>{`  ·  ${days}`}</Text> : null}
            </Text>
          </View>
        ) : null}
      </Pressable>

      {/* Results are what most students open this screen for, so they get
          the card's one button once they are out. */}
      <View style={styles.footer}>
        {resultsOut ? (
          <Pressable
            onPress={() => go("exam-result")}
            accessibilityRole="button"
            accessibilityLabel={t("View results for {0}", [name])}
            style={({ pressed }) => [styles.cta, pressed && styles.ctaPressed]}
          >
            <ExamScoreLine width={20} height={20} color={c.onPrimary} />
            <Text style={styles.ctaText}>{t("View results")}</Text>
            <Forward width={16} height={16} color={c.onPrimary} />
          </Pressable>
        ) : (
          <View style={styles.pending} accessibilityLabel={t("Results not released yet")}>
            <ClockLine width={16} height={16} color={mutedText} />
            <Text style={[styles.pendingText, { color: mutedText }]}>{t("Results not released yet")}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    card: {
      backgroundColor: c.card,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: c.border,
      overflow: "hidden",
    },
    body: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 16, gap: 12 },
    top: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
    tags: { flex: 1, flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 },
    menuBtn: { width: 32, height: 32, marginTop: -2, marginRight: -6, borderRadius: 16, alignItems: "center", justifyContent: "center" },
    title: { fontFamily: "Poppins_700Bold", fontSize: 18, lineHeight: 26, color: c.textPrimary },
    inline: { flexDirection: "row", alignItems: "center", gap: 6 },
    subtitle: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.textSecondary, flexShrink: 1 },
    period: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.textPrimary, flexShrink: 1 },
    days: { fontFamily: "Poppins_500Medium", color: c.scheme === "dark" ? c.textSecondary : c.textMuted },
    footer: { paddingHorizontal: 16, paddingBottom: 16 },
    cta: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      minHeight: 48,
      borderRadius: 14,
      backgroundColor: c.primary,
    },
    ctaPressed: { backgroundColor: c.primaryPressed },
    ctaText: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.onPrimary },
    pending: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      minHeight: 40,
      borderRadius: 14,
      borderWidth: 1,
      borderStyle: "dashed",
      borderColor: c.border,
    },
    pendingText: { fontFamily: "Poppins_500Medium", fontSize: 13 },
  });
