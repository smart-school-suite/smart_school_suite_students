import { useRouter } from "expo-router";
import { Platform, Pressable, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import { Announcement } from "../../assets/icons/Announcement";
import { Arrow } from "../../assets/icons/Arrow";
import { CalendarLine } from "../../assets/icons/CalendarLine";
import { ClockLine } from "../../assets/icons/ClockLine";
import { Dash } from "../../assets/icons/Dash";
import { Level } from "../../assets/icons/Level";
import { Option } from "../../assets/icons/Option";
import { colorPrimitives } from "../../constants/theme";
import { examDisplayName, examKind } from "../../utils/examData";
import { formatDate, getTimeLeftToStart } from "../../utils/functions";
import Pill from "../home/Pill";
import { softTone, tagTone } from "../../theme/palette";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { t } from "../../i18n/t";
// Where the exam stands today, for the status pill.
export function examStatus(startDate, endDate) {
  const toDate = (d) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d ?? ""));
    const date = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(d);
    return isNaN(date.getTime()) ? null : date;
  };
  const start = toDate(startDate);
  const end = toDate(endDate);
  const now = new Date();
  if (end) end.setHours(23, 59, 59, 999);
  if (start && now < start) {
    return { label: getTimeLeftToStart(startDate), color: colorPrimitives.primary[700], backgroundColor: colorPrimitives.primary[100] };
  }
  if (end && now > end) {
    return { label: t("Ended"), color: colorPrimitives.light.colorTextMuted, backgroundColor: "#eef1f3" };
  }
  if (start) return { label: t("Ongoing"), color: "#1f7a1f", backgroundColor: colorPrimitives.success[100] };
  return null;
}

export function ExamCard(props) {
  const p = useColors();
  const examStyles = useThemedStyles(makeExamStyles);
  const rawStatus = examStatus(props.start_date, props.end_date);
  const status = rawStatus ? { ...rawStatus, ...softTone(rawStatus.color, rawStatus.backgroundColor, p) } : null;
  const baseKind = examKind(props.exam_name, props.exam_kind);
  const kind = { ...baseKind, ...tagTone(baseKind, p) };
  const name = examDisplayName(props.exam_name);
  const subtitle = [props.specialty_name, props.level_name].filter(Boolean).join(" · ");
  const payload = {
    examId: props.exam_id,
    examName: name,
    resit: baseKind.id === "resit",
    specialtyName: props.specialty_name,
    levelName: props.level_name,
    description: props.description,
    startDate: props.start_date,
    endDate: props.end_date,
  };
  // Tapping the card (or its arrow) opens the exam details drawer.
  const { onPress, ...exam } = props;
  const open = () => (onPress ? onPress() : SheetManager.show("exam-sheet", { payload: { ...payload, exam, scheme: p.scheme } }));

  return (
    <Pressable
      onPress={open}
      // On the web a button role renders <button>, which cannot hold the
      // options and arrow buttons inside the card.
      accessibilityRole={Platform.OS === "web" ? undefined : "button"}
      accessibilityHint={t("Shows the exam details")}
      style={({ pressed }) => [examStyles.card, pressed && { opacity: 0.92 }]}
    >
      <View style={examStyles.topRow}>
        <View style={examStyles.tags}>
          <Pill label={kind.label} color={kind.color} backgroundColor={kind.backgroundColor} />
          {status ? (
            <View style={[examStyles.pill, { backgroundColor: status.backgroundColor }]}>
              <ClockLine width={14} height={14} color={status.color} />
              <Text style={[examStyles.pillText, { color: status.color }]}>{status.label}</Text>
            </View>
          ) : null}
        </View>
        <Pressable
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={t("Exam options")}
          style={({ pressed }) => [examStyles.optionBtn, pressed && { backgroundColor: p.pressed }]}
          onPress={() => SheetManager.show("exam-action-sheet", { payload: { ...payload, scheme: p.scheme } })}
        >
          <Option width={22} height={22} color={p.textSecondary} />
        </Pressable>
      </View>

      <View style={{ gap: 4 }}>
        <Text style={examStyles.title} numberOfLines={2}>
          {name}
        </Text>
        {subtitle ? (
          <View style={examStyles.inline}>
            <Level height={16} width={16} color={p.textSecondary} />
            <Text style={examStyles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          </View>
        ) : null}
      </View>

      {props.description ? (
        <Text style={examStyles.description} numberOfLines={3}>
          {props.description}
        </Text>
      ) : null}

      <View style={examStyles.footer}>
        <View style={[examStyles.inline, { gap: 10, flexShrink: 1 }]}>
          <View style={examStyles.dateIcon}>
            <CalendarLine width={20} height={20} color={p.primaryText} />
          </View>
          <View style={{ flexShrink: 1 }}>
            <Text style={examStyles.dateLabel}>{t("Exam period")}</Text>
            <View style={examStyles.inline}>
              <Text style={examStyles.dateValue}>{formatDate(props.start_date)}</Text>
              <Dash width={14} height={14} color={p.textPrimary} />
              <Text style={examStyles.dateValue}>{formatDate(props.end_date)}</Text>
            </View>
          </View>
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={t("Open {0}", [name])}
          style={examStyles.openBtn}
          onPress={open}
        >
          <View style={{ transform: [{ rotate: "45deg" }] }}>
            <Arrow height={18} width={18} color={p.onPrimary} />
          </View>
        </TouchableOpacity>
      </View>
    </Pressable>
  );
}

const makeExamStyles = (c) =>
  StyleSheet.create({
  card: {
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 20,
    padding: 16,
    gap: 12,
  },
  tags: { flexDirection: "row", alignItems: "center", gap: 8, flexShrink: 1, flexWrap: "wrap" },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 999,
  },
  pillText: { fontFamily: "Poppins_600SemiBold", fontSize: 12, lineHeight: 16 },
  optionBtn: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  title: { fontFamily: "Poppins_700Bold", fontSize: 18, lineHeight: 26, color: c.textPrimary },
  inline: { flexDirection: "row", alignItems: "center", gap: 6 },
  subtitle: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.textSecondary, flexShrink: 1 },
  description: {
    fontFamily: "Poppins_400Regular",
    fontSize: 14,
    lineHeight: 21,
    color: c.textSecondary,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: c.border,
  },
  dateIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: c.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  dateLabel: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.scheme === "dark" ? c.textSecondary : c.textMuted },
  dateValue: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.textPrimary },
  openBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.primary,
  },
  });

/** "Results are out" banner shown above an exam whose results were released. */
export function ExamResultCard(props) {
  const router = useRouter();
  const open = () => {
    if (props?.exam_id) router.push(`/exam/exam-result/${encodeURIComponent(props.exam_id)}`);
  };
  return (
    <View style={resultStyles.card}>
      <View style={resultStyles.row}>
        <View style={resultStyles.icon}>
          <Announcement color={colorPrimitives.primary[700]} width={20} height={20} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={resultStyles.title}>{examDisplayName(props.result_title ?? t("Results are out"))}</Text>
          {props.result_message ? <Text style={resultStyles.body}>{props.result_message}</Text> : null}
        </View>
      </View>
      <TouchableOpacity style={resultStyles.button} accessibilityRole="button" onPress={open}>
        <Text style={resultStyles.buttonText}>{t("View results")}</Text>
      </TouchableOpacity>
    </View>
  );
}

const resultStyles = StyleSheet.create({
  card: {
    gap: 12,
    padding: 16,
    borderRadius: 20,
    backgroundColor: colorPrimitives.primary[50],
    borderWidth: 1,
    borderColor: colorPrimitives.primary[100],
  },
  row: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#ffffff",
  },
  title: { fontFamily: "Poppins_600SemiBold", fontSize: 15, lineHeight: 22, color: colorPrimitives.light.colorTextPrimary },
  body: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 20, color: colorPrimitives.light.colorTextSecondary },
  button: {
    height: 46,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colorPrimitives.light.colorPrimary,
  },
  buttonText: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: "#ffffff" },
});
