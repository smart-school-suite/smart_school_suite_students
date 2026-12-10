import { StyleSheet, Text, View } from "react-native";
import { CheckFilled } from "../../assets/icons/CheckFilled";
import { ClockLine } from "../../assets/icons/ClockLine";
import { Location } from "../../assets/icons/Location";
import { UserLine } from "../../assets/icons/UserLine";
import { colorPrimitives } from "../../constants/theme";
import { formatClock, formatCountdown, formatDuration } from "../../utils/schedule";
import { JointPill } from "../course/courseParts";
import Pill from "./Pill";

const c = colorPrimitives;
const red = c.danger;
const fern = c.fern;

// The "Up next" bar fills over the last hour before a class starts.
const NEXT_WINDOW_MS = 60 * 60 * 1000;

// Every card is white. A live class keeps the normal border (red would feel
// urgent): only its Live tag says so, and its countdown runs in calm fern
// green. The next one has a soft primary outline; finished ones fade.
const VARIANTS = {
  ongoing: {
    card: { borderColor: c.light.colorBorder },
    title: c.light.colorTextPrimary,
    text: c.light.colorTextSecondary,
    pill: { label: "Live", color: red[700], backgroundColor: red[50], live: true },
  },
  next: {
    card: { borderColor: c.primary[200] },
    title: c.light.colorTextPrimary,
    text: c.light.colorTextSecondary,
    pill: { label: "Up next", color: c.primary[700], backgroundColor: c.primary[100] },
  },
  upcoming: {
    card: { borderColor: c.light.colorBorder },
    title: c.light.colorTextPrimary,
    text: c.light.colorTextSecondary,
    pill: { label: "Later", color: c.light.colorTextSecondary, backgroundColor: "#eef2f5" },
  },
  done: {
    card: { borderColor: c.light.colorBorder, backgroundColor: c.light.colorSurface },
    title: c.light.colorTextMuted,
    text: c.light.colorTextMuted,
    pill: { label: "Done", color: c.light.colorTextMuted, backgroundColor: "#eef1f3" },
  },
};

// A full-width bar under a title row: it balances the card better than a
// ring squeezed into one corner. `value` is 0..1 of the bar filled.
function ProgressFooter({ value, title, aside, color, fill, track, label }) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <View style={styles.progress}>
      <View style={styles.progressHead}>
        <Text style={[styles.footerTitle, { color }]} numberOfLines={1}>
          {title}
        </Text>
        {aside ? (
          <Text style={[styles.aside, { color }]} numberOfLines={1}>
            {aside}
          </Text>
        ) : null}
      </View>
      <View
        style={[styles.track, { backgroundColor: track }]}
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={label}
        accessibilityValue={{ min: 0, max: 100, now: pct }}
      >
        <View style={[styles.fill, { width: `${pct}%`, backgroundColor: fill }]} />
      </View>
    </View>
  );
}

/**
 * One class on the timetable. Expects an item from `getDaySchedule`
 * (status, start, end, progress, msToStart, msToEnd + the course fields).
 * `isToday` decides whether live countdowns are shown.
 */
export default function TimetableCard({ item, width, isToday = true }) {
  const v = VARIANTS[item.status] ?? VARIANTS.upcoming;
  const totalMs = item.end - item.start;
  const timeRange = `${formatClock(item.start)} – ${formatClock(item.end)}`;

  let footer = null;
  if (item.status === "ongoing") {
    footer = (
      <ProgressFooter
        value={item.progress}
        title={`Ends ${formatCountdown(item.msToEnd)}`}
        aside={`${Math.round(item.progress * 100)}% done`}
        color={fern[700]}
        fill={fern[500]}
        track={fern[100]}
        label="Lecture progress"
      />
    );
  } else if (item.status === "next" && isToday) {
    footer = (
      <ProgressFooter
        value={1 - Math.min(1, item.msToStart / NEXT_WINDOW_MS)}
        title={`Starts ${formatCountdown(item.msToStart)}`}
        color={c.primary[700]}
        fill={c.light.colorPrimary}
        track={c.primary[100]}
        label="Time until the lecture starts"
      />
    );
  } else if (item.status === "upcoming" && isToday) {
    footer = <Text style={[styles.footerText, { color: v.text }]}>Starts {formatCountdown(item.msToStart)}</Text>;
  } else if (item.status === "upcoming" || item.status === "next") {
    footer = (
      <Text style={[styles.footerText, { color: v.text }]}>
        Scheduled for {item.start.toLocaleDateString("en-GB", { weekday: "long" })}
      </Text>
    );
  } else if (item.status === "done") {
    footer = (
      <View style={styles.inline}>
        <CheckFilled width={14} height={14} color={v.text} />
        <Text style={[styles.footerText, { color: v.text }]}>Completed</Text>
      </View>
    );
  }

  const pill = isToday || item.status === "done" ? v.pill : { ...VARIANTS.upcoming.pill, label: "Scheduled" };

  return (
    <View
      style={[styles.card, v.card, { width }]}
      accessible
      accessibilityLabel={`${item.course_title}, ${item.course_code}${item.is_joint ? ", joint course" : ""}. ${pill.label}. ${timeRange} in ${item.hall_name} with ${item.teacher_name}.`}
    >
      <View style={styles.topRow}>
        <Pill {...pill} />
        <View style={styles.codeRow}>
          {item.is_joint ? <JointPill /> : null}
          <Text style={[styles.code, { color: v.text }]}>{item.course_code}</Text>
        </View>
      </View>

      <Text style={[styles.title, { color: v.title }]} numberOfLines={2}>
        {item.course_title}
      </Text>

      <View style={styles.inline}>
        <ClockLine width={16} height={16} color={v.text} />
        <Text style={[styles.time, { color: v.title }]}>{timeRange}</Text>
        <Text style={[styles.meta, { color: v.text }]}>· {formatDuration(totalMs / 60000)}</Text>
      </View>

      <View style={styles.metaRow}>
        <View style={[styles.inline, { flexShrink: 1 }]}>
          <UserLine width={15} height={15} color={v.text} />
          <Text style={[styles.meta, { color: v.text }]} numberOfLines={1}>
            {item.teacher_name}
          </Text>
        </View>
        <View style={[styles.inline, { flexShrink: 0, maxWidth: "45%" }]}>
          <Location width={15} height={15} color={v.text} />
          <Text style={[styles.meta, { color: v.text }]} numberOfLines={1}>
            {item.hall_name}
          </Text>
        </View>
      </View>

      {footer ? <View style={styles.divider} /> : null}
      {footer}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderRadius: 20,
    padding: 16,
    gap: 10,
    minHeight: 214,
  },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  codeRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  code: { fontFamily: "Poppins_600SemiBold", fontSize: 12, letterSpacing: 0.4 },
  title: { fontFamily: "Poppins_700Bold", fontSize: 17, lineHeight: 24 },
  time: { fontFamily: "Poppins_600SemiBold", fontSize: 14 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 16 },
  inline: { flexDirection: "row", alignItems: "center", gap: 6 },
  meta: { fontFamily: "Poppins_500Medium", fontSize: 13, flexShrink: 1 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: c.light.colorBorder, marginTop: "auto" },
  progress: { gap: 6 },
  progressHead: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 12 },
  footerTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 14, flexShrink: 1 },
  aside: { fontFamily: "Poppins_600SemiBold", fontSize: 12, flexShrink: 0, maxWidth: "45%" },
  track: { height: 4, borderRadius: 2, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 2 },
  footerText: { fontFamily: "Poppins_600SemiBold", fontSize: 13 },
});
