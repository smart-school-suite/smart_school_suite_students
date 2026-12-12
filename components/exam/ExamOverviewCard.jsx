import { useRouter } from "expo-router";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import { CalendarLine } from "../../assets/icons/CalendarLine";
import { CheckFilled } from "../../assets/icons/CheckFilled";
import { ClockLine } from "../../assets/icons/ClockLine";
import { ExamScoreLine } from "../../assets/icons/ExamScoreLine";
import { FormLine } from "../../assets/icons/FormLine";
import { Forward } from "../../assets/icons/Forward";
import { Level } from "../../assets/icons/Level";
import { Scale } from "../../assets/icons/Scale";
import { softTone, tagTone } from "../../theme/palette";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { examDays, examDisplayName, examKind, examPeriod } from "../../utils/examData";
import Pill from "../home/Pill";
import { examStatus } from "../card/Exam";

/**
 * One action on an exam card. `state` says whether it can be used now:
 * "ready" (highlighted), "open" (plain), or "waiting" (shown but not
 * tappable, with `note` saying why).
 */
function Action({ icon: Icon, label, note, state, onPress }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const enabled = state !== "waiting";
  const ready = state === "ready";
  const accent = ready ? c.primaryText : enabled ? c.textPrimary : c.textMuted;
  return (
    <Pressable
      onPress={enabled ? onPress : undefined}
      disabled={!enabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: !enabled }}
      accessibilityLabel={`${label}, ${note}`}
      style={({ pressed }) => [
        styles.action,
        ready && { backgroundColor: c.primarySoft },
        // Dark text colours sit close together, so a tile that isn't ready is
        // dimmed as a whole to read as unavailable.
        !enabled && c.scheme === "dark" && styles.actionWaitingDark,
        pressed && enabled && styles.actionPressed,
      ]}
    >
      <Icon width={22} height={22} color={accent} />
      <Text style={[styles.actionLabel, !enabled && styles.actionLabelWaiting]} numberOfLines={1}>
        {label}
      </Text>
      <Text style={[styles.actionNote, { color: ready ? accent : c.scheme === "dark" ? c.textSecondary : c.textMuted }]} numberOfLines={1}>
        {note}
      </Text>
    </Pressable>
  );
}

/**
 * One exam on the Exams screen, built around what a student comes here to do.
 * Whether its results are out shows at the top of the card itself, with a
 * "View results" button at the bottom once they are. Timetable, grade scale
 * and Form B sit above it, each saying if it is ready yet. Tapping the rest
 * of the card opens the exam's details.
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
  const timetableReady = exam.timetable_created !== false;
  const resultsOut = exam.result_released === true;
  const id = encodeURIComponent(exam.exam_id);
  const go = (section) => router.push(`/exam/${section}/${id}`);
  const mutedText = c.scheme === "dark" ? c.textSecondary : c.textMuted;
  const openDetails = () => SheetManager.show("exam-sheet", { payload: { exam, scheme: c.scheme } });

  return (
    <View style={[styles.card, resultsOut && styles.cardResults]}>
      {resultsOut ? (
        <View style={styles.band} accessibilityLabel={`Results are out for ${name}`}>
          <View style={styles.bandIcon}>
            <CheckFilled width={16} height={16} color={c.successText} />
          </View>
          <Text style={styles.bandTitle} numberOfLines={1}>
            Results are out
          </Text>
        </View>
      ) : null}

      <Pressable
        onPress={openDetails}
        // A nested <button> is invalid on web; the actions below are buttons.
        accessibilityRole={Platform.OS === "web" ? undefined : "button"}
        accessibilityHint="Shows the exam details"
        style={({ pressed }) => [styles.body, pressed && { opacity: 0.85 }]}
      >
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

      <View style={styles.footer}>
        <View style={styles.actions}>
          <Action
            icon={CalendarLine}
            label="Timetable"
            state={timetableReady ? "ready" : "waiting"}
            note={timetableReady ? "Published" : "Not yet"}
            onPress={() => go("exam-timetable")}
          />
          <Action icon={Scale} label="Grade scale" state="open" note="View" onPress={() => go("exam-grading")} />
          {/* Form B has no download in the API yet, so it says so instead of
              pretending to work. */}
          <Action icon={FormLine} label="Form B" state="waiting" note="Soon" />
        </View>

        {/* Results are what most students open this screen for, so they get
            the card's one main button once they are out. */}
        {resultsOut ? (
          <Pressable
            onPress={() => go("exam-result")}
            accessibilityRole="button"
            accessibilityLabel={`View results for ${name}`}
            style={({ pressed }) => [styles.cta, pressed && styles.ctaPressed]}
          >
            <ExamScoreLine width={20} height={20} color={c.onPrimary} />
            <Text style={styles.ctaText}>View results</Text>
            <Forward width={16} height={16} color={c.onPrimary} />
          </Pressable>
        ) : (
          <View style={styles.pending} accessibilityLabel="Results not released yet">
            <ClockLine width={16} height={16} color={mutedText} />
            <Text style={[styles.pendingText, { color: mutedText }]}>Results not released yet</Text>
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
    cardResults: { borderColor: c.successBorder },
    band: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingVertical: 10,
      paddingHorizontal: 16,
      backgroundColor: c.successSoft,
      borderBottomWidth: 1,
      borderBottomColor: c.successBorder,
    },
    bandIcon: { flexShrink: 0 },
    bandTitle: { flex: 1, fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.successText },
    body: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 14, gap: 12 },
    tags: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 },
    title: { fontFamily: "Poppins_700Bold", fontSize: 18, lineHeight: 26, color: c.textPrimary },
    inline: { flexDirection: "row", alignItems: "center", gap: 6 },
    subtitle: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.textSecondary, flexShrink: 1 },
    period: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.textPrimary, flexShrink: 1 },
    days: { fontFamily: "Poppins_500Medium", color: c.scheme === "dark" ? c.textSecondary : c.textMuted },
    footer: {
      gap: 10,
      padding: 12,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: c.border,
    },
    actions: { flexDirection: "row", gap: 8 },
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
    action: {
      flex: 1,
      minWidth: 0,
      alignItems: "center",
      gap: 2,
      paddingVertical: 10,
      paddingHorizontal: 4,
      borderRadius: 14,
      backgroundColor: c.cardMuted,
    },
    actionPressed: { opacity: 0.7 },
    actionWaitingDark: { opacity: 0.5 },
    actionLabel: { marginTop: 4, fontFamily: "Poppins_600SemiBold", fontSize: 12, color: c.textPrimary },
    actionLabelWaiting: { color: c.scheme === "dark" ? c.textSecondary : c.textMuted },
    actionNote: { fontFamily: "Poppins_500Medium", fontSize: 11 },
  });
