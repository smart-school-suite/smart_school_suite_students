import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { CheckFilled } from "../../assets/icons/CheckFilled";
import { Location } from "../../assets/icons/Location";
import { colorPrimitives } from "../../constants/theme";
import { formatClock, formatCountdown, formatDuration } from "../../utils/schedule";
import { TAG_COLORS } from "../../utils/tagColors";
import { lecturerInitials } from "../course/courseParts";
import Pill from "../home/Pill";
import Avatar from "../ui/Avatar";

const c = colorPrimitives;
const red = c.danger;

// Same language as Home's timetable: a live lecture is marked in red, the
// next one in primary, finished ones fade.
const STATUS = {
  ongoing: { border: red[200], rail: red[500], pill: { label: "Live", color: red[700], backgroundColor: red[50], live: true } },
  next: { border: c.light.colorPrimary, rail: c.light.colorPrimary, pill: { label: "Up next", color: c.primary[700], backgroundColor: c.primary[100] } },
  upcoming: { border: c.light.colorBorder, rail: c.light.colorBorder, pill: null },
  done: { border: c.light.colorBorder, rail: c.light.colorBorder, pill: null },
};

/** "Ends in 25 min" / "Starts in 40 min" / "Completed", only for today. */
function StatusLine({ item }) {
  if (item.status === "ongoing") {
    return <Text style={[styles.statusText, { color: red[700] }]}>Ends {formatCountdown(item.msToEnd)}</Text>;
  }
  if (item.status === "next" || item.status === "upcoming") {
    return (
      <Text style={[styles.statusText, { color: item.status === "next" ? c.primary[700] : c.light.colorTextSecondary }]}>
        Starts {formatCountdown(item.msToStart)}
      </Text>
    );
  }
  if (item.status === "done") {
    return (
      <View style={styles.inline}>
        <CheckFilled width={14} height={14} color={c.light.colorTextMuted} />
        <Text style={[styles.statusText, { color: c.light.colorTextMuted }]}>Completed</Text>
      </View>
    );
  }
  return null;
}

/**
 * One lecture in the day's agenda: times on the left, the lecture on the right.
 * `item` comes from getDaySchedule; statuses are only shown for today.
 */
export function LectureRow({ item, isToday, onPress }) {
  const status = isToday ? item.status : "upcoming";
  const v = STATUS[status] ?? STATUS.upcoming;
  const done = status === "done";
  const fg = done ? c.light.colorTextMuted : c.light.colorTextPrimary;
  const sub = done ? c.light.colorTextMuted : c.light.colorTextSecondary;

  return (
    <View style={styles.row}>
      <View style={styles.times}>
        <Text style={[styles.start, { color: fg }]}>{formatClock(item.start)}</Text>
        <Text style={styles.end}>{formatClock(item.end)}</Text>
      </View>

      <Pressable
        onPress={onPress}
        accessibilityRole={Platform.OS === "web" ? undefined : "button"}
        accessibilityLabel={`${item.course_title}, ${formatClock(item.start)} to ${formatClock(item.end)}${item.hall_name ? ` in ${item.hall_name}` : ""}`}
        accessibilityHint="Shows the lecture details"
        style={({ pressed }) => [
          styles.card,
          { borderColor: v.border, borderWidth: status === "ongoing" || status === "next" ? 1.5 : 1 },
          done && styles.cardDone,
          pressed && styles.cardPressed,
        ]}
      >
        <View style={[styles.rail, { backgroundColor: v.rail }]} />
        <View style={styles.body}>
          <View style={styles.topRow}>
            <Text style={[styles.code, { color: sub }]}>{item.course_code}</Text>
            {isToday && v.pill ? <Pill {...v.pill} /> : <Text style={styles.length}>{formatDuration(item.minutes)}</Text>}
          </View>

          <Text style={[styles.title, { color: fg }]} numberOfLines={2}>
            {item.course_title}
          </Text>

          <View style={styles.meta}>
            {item.teacher_name ? (
              <View style={[styles.inline, styles.shrink]}>
                <Avatar
                  sources={item.teacher_avatar ? [item.teacher_avatar] : []}
                  initials={lecturerInitials(item.teacher_name)}
                  size={22}
                  accessibilityLabel={item.teacher_name}
                />
                <Text style={[styles.metaText, { color: sub }]} numberOfLines={1}>
                  {item.teacher_name}
                </Text>
              </View>
            ) : null}
            {item.hall_name ? (
              <View style={[styles.inline, styles.shrink]}>
                <Location width={15} height={15} color={sub} />
                <Text style={[styles.metaText, { color: sub }]} numberOfLines={1}>
                  {item.hall_name}
                </Text>
                {item.isLab ? (
                  <View style={styles.lab}>
                    <Text style={styles.labText}>Lab</Text>
                  </View>
                ) : null}
              </View>
            ) : null}
          </View>

          {isToday ? <StatusLine item={{ ...item, status }} /> : null}
        </View>
      </Pressable>
    </View>
  );
}

/** A break between lectures. */
export function BreakRow({ item }) {
  return (
    <View style={styles.row}>
      <View style={styles.times}>
        <Text style={styles.end}>{formatClock(item.start)}</Text>
      </View>
      <View style={styles.break}>
        <Text style={styles.breakText}>
          Break · {formatDuration(item.minutes)}
          <Text style={styles.breakTime}>{`  until ${formatClock(item.end)}`}</Text>
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 12 },
  times: { width: 62, paddingTop: 14, alignItems: "flex-end" },
  start: { fontFamily: "Poppins_600SemiBold", fontSize: 13 },
  end: { fontFamily: "Poppins_400Regular", fontSize: 12, color: c.light.colorTextMuted },
  card: {
    flex: 1,
    flexDirection: "row",
    overflow: "hidden",
    borderRadius: 18,
    backgroundColor: "#ffffff",
  },
  cardDone: { backgroundColor: c.light.colorSurface },
  cardPressed: { backgroundColor: c.primary[50] },
  rail: { width: 4 },
  body: { flex: 1, padding: 14, gap: 6 },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  code: { fontFamily: "Poppins_600SemiBold", fontSize: 12, letterSpacing: 0.5 },
  length: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.light.colorTextMuted },
  title: { fontFamily: "Poppins_700Bold", fontSize: 16, lineHeight: 22 },
  meta: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 14, rowGap: 6 },
  inline: { flexDirection: "row", alignItems: "center", gap: 6 },
  shrink: { flexShrink: 1 },
  metaText: { fontFamily: "Poppins_500Medium", fontSize: 12, flexShrink: 1 },
  lab: { paddingVertical: 1, paddingHorizontal: 6, borderRadius: 999, backgroundColor: TAG_COLORS.slate.backgroundColor, borderWidth: 1, borderColor: "#e2e8f0" },
  labText: { fontFamily: "Poppins_600SemiBold", fontSize: 10, color: TAG_COLORS.slate.color },
  statusText: { fontFamily: "Poppins_600SemiBold", fontSize: 12 },
  break: {
    flex: 1,
    justifyContent: "center",
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: c.light.colorBorder,
  },
  breakText: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.light.colorTextSecondary },
  breakTime: { fontFamily: "Poppins_400Regular", fontSize: 12, color: c.light.colorTextMuted },
});
