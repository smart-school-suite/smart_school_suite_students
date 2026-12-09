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
import { lightModeStyles } from "../../styles/theme/light";
import { utilityStyles } from "../../styles/utility";
import { formatDate, getTimeLeftToStart } from "../../utils/functions";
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
    return { label: "Ended", color: colorPrimitives.light.colorTextMuted, backgroundColor: "#eef1f3" };
  }
  if (start) return { label: "Ongoing", color: "#1f7a1f", backgroundColor: colorPrimitives.success[100] };
  return null;
}

export function ExamCard(props) {
  const status = examStatus(props.start_date, props.end_date);
  const subtitle = [props.specialty_name, props.level_name].filter(Boolean).join(" · ");
  const payload = {
    examId: props.exam_id,
    examName: props.exam_name,
    specialtyName: props.specialty_name,
    levelName: props.level_name,
    description: props.description,
    startDate: props.start_date,
    endDate: props.end_date,
  };
  // Tapping the card (or its arrow) opens the exam details drawer.
  const { onPress, ...exam } = props;
  const open = () => (onPress ? onPress() : SheetManager.show("exam-sheet", { payload: { ...payload, exam } }));

  return (
    <Pressable
      onPress={open}
      // On the web a button role renders <button>, which cannot hold the
      // options and arrow buttons inside the card.
      accessibilityRole={Platform.OS === "web" ? undefined : "button"}
      accessibilityHint="Shows the exam details"
      style={({ pressed }) => [examStyles.card, pressed && { opacity: 0.92 }]}
    >
      <View style={examStyles.topRow}>
        {status ? (
          <View style={[examStyles.pill, { backgroundColor: status.backgroundColor }]}>
            <ClockLine width={14} height={14} color={status.color} />
            <Text style={[examStyles.pillText, { color: status.color }]}>{status.label}</Text>
          </View>
        ) : (
          <View />
        )}
        <Pressable
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Exam options"
          style={({ pressed }) => [examStyles.optionBtn, pressed && { backgroundColor: colorPrimitives.primary[50] }]}
          onPress={() => SheetManager.show("exam-action-sheet", { payload })}
        >
          <Option width={22} height={22} color={colorPrimitives.light.colorTextSecondary} />
        </Pressable>
      </View>

      <View style={{ gap: 4 }}>
        <Text style={examStyles.title} numberOfLines={2}>
          {props.exam_name}
        </Text>
        {subtitle ? (
          <View style={examStyles.inline}>
            <Level height={16} width={16} color={colorPrimitives.light.colorTextSecondary} />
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
            <CalendarLine width={20} height={20} color={colorPrimitives.primary[700]} />
          </View>
          <View style={{ flexShrink: 1 }}>
            <Text style={examStyles.dateLabel}>Exam period</Text>
            <View style={examStyles.inline}>
              <Text style={examStyles.dateValue}>{formatDate(props.start_date)}</Text>
              <Dash width={14} height={14} color={colorPrimitives.light.colorTextPrimary} />
              <Text style={examStyles.dateValue}>{formatDate(props.end_date)}</Text>
            </View>
          </View>
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={`Open ${props.exam_name ?? "exam"}`}
          style={examStyles.openBtn}
          onPress={open}
        >
          <View style={{ transform: [{ rotate: "45deg" }] }}>
            <Arrow height={18} width={18} color={colorPrimitives.light.colorOnPrimary} />
          </View>
        </TouchableOpacity>
      </View>
    </Pressable>
  );
}

const examStyles = StyleSheet.create({
  card: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: colorPrimitives.light.colorBorder,
    borderRadius: 20,
    padding: 16,
    gap: 12,
  },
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
  title: { fontFamily: "Poppins_700Bold", fontSize: 18, lineHeight: 26, color: colorPrimitives.light.colorTextPrimary },
  inline: { flexDirection: "row", alignItems: "center", gap: 6 },
  subtitle: { fontFamily: "Poppins_500Medium", fontSize: 13, color: colorPrimitives.light.colorTextSecondary, flexShrink: 1 },
  description: {
    fontFamily: "Poppins_400Regular",
    fontSize: 14,
    lineHeight: 21,
    color: colorPrimitives.light.colorTextSecondary,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colorPrimitives.light.colorBorder,
  },
  dateIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colorPrimitives.primary[50],
    alignItems: "center",
    justifyContent: "center",
  },
  dateLabel: { fontFamily: "Poppins_500Medium", fontSize: 12, color: colorPrimitives.light.colorTextMuted },
  dateValue: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: colorPrimitives.light.colorTextPrimary },
  openBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colorPrimitives.light.colorPrimary,
  },
});

export function ExamResultCard(props) {
  const router = useRouter();
  return (
    <>
      <View
        style={[
          utilityStyles.flexCol,
          utilityStyles.pSm,
          utilityStyles.roundedXl,
          lightModeStyles.borderColor,
          utilityStyles.gSm,
          { borderWidth: 0.5 },
        ]}
      >
        <View
          style={[
            utilityStyles.flexRow,
            utilityStyles.alignCenter,
            utilityStyles.gSm,
          ]}
        >
          <View>
            <Announcement
              color={colorPrimitives.light.colorTextPrimary}
              width={24}
              height={24}
            />
          </View>
          <Text
            style={[
              utilityStyles.textMd,
              utilityStyles.fontSemiBold,
              lightModeStyles.textLight,
            ]}
          >
            {props.result_title}
          </Text>
        </View>
        <View>
          <Text
            style={[
              utilityStyles.textMd,
              utilityStyles.fontMedium,
              lightModeStyles.textLight,
              {
                letterSpacing: 0.2,
                lineHeight: 20,
              },
            ]}
          >
            {props.result_message}
          </Text>
        </View>
        <TouchableOpacity
          style={[
            lightModeStyles.bgPrimary,
            utilityStyles.w100,
            utilityStyles.roundedCircle,
            utilityStyles.flexCol,
            utilityStyles.alignCenter,
            utilityStyles.justifyCenter,
            {
              height: 50,
              padding: 12,
            },
          ]}
          onPress={() => {
            if (props?.exam_id) {
              router.push(`/exam/exam-result/${encodeURIComponent(props.exam_id)}`);
            }
          }}
        >
          <Text
            style={[
              utilityStyles.textSm,
              utilityStyles.fontMedium,
              lightModeStyles.colorOnPrimary,
            ]}
          >
            View Results
          </Text>
        </TouchableOpacity>
      </View>
    </>
  );
}
