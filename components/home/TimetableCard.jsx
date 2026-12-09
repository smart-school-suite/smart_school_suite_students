import { StyleSheet, Text, View } from "react-native";
import { CheckFilled } from "../../assets/icons/CheckFilled";
import { ClockLine } from "../../assets/icons/ClockLine";
import { Location } from "../../assets/icons/Location";
import { UserLine } from "../../assets/icons/UserLine";
import { colorPrimitives } from "../../constants/theme";
import { formatClock, formatCountdown, formatDuration } from "../../utils/schedule";
import Pill from "./Pill";

const c = colorPrimitives;

// Look of the card for each status: the ongoing class stands out, the next one
// is outlined in primary, later classes stay neutral and finished ones fade.
const VARIANTS = {
  ongoing: {
    card: { backgroundColor: c.primary[700], borderColor: c.primary[700] },
    title: "#ffffff",
    text: "rgba(255,255,255,0.86)",
    icon: "rgba(255,255,255,0.86)",
    pill: { label: "Ongoing", color: "#ffffff", backgroundColor: "rgba(255,255,255,0.18)", live: true },
  },
  next: {
    card: { backgroundColor: "#ffffff", borderColor: c.light.colorPrimary, borderWidth: 1.5 },
    title: c.light.colorTextPrimary,
    text: c.light.colorTextSecondary,
    icon: c.light.colorTextSecondary,
    pill: { label: "Up next", color: c.primary[700], backgroundColor: c.primary[100] },
  },
  upcoming: {
    card: { backgroundColor: "#ffffff", borderColor: c.light.colorBorder },
    title: c.light.colorTextPrimary,
    text: c.light.colorTextSecondary,
    icon: c.light.colorTextSecondary,
    pill: { label: "Later", color: c.light.colorTextSecondary, backgroundColor: "#eef2f5" },
  },
  done: {
    card: { backgroundColor: c.light.colorSurface, borderColor: c.light.colorBorder },
    title: c.light.colorTextMuted,
    text: c.light.colorTextMuted,
    icon: c.light.colorTextMuted,
    pill: { label: "Done", color: c.light.colorTextMuted, backgroundColor: "#eef1f3" },
  },
};

/**
 * One class on the timetable. Expects an item from `getDaySchedule`
 * (status, start, end, progress, msToStart, msToEnd + the course fields).
 * `isToday` decides whether live countdowns are shown.
 */
export default function TimetableCard({ item, width, isToday = true }) {
  const v = VARIANTS[item.status] ?? VARIANTS.upcoming;
  const durationMin = (item.end - item.start) / 60000;
  const timeRange = `${formatClock(item.start)} – ${formatClock(item.end)}`;

  let footer = null;
  if (item.status === "ongoing") {
    footer = (
      <View style={styles.footer}>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${Math.round(item.progress * 100)}%` }]} />
        </View>
        <Text style={[styles.footerText, { color: "#ffffff" }]}>
          Ends {formatCountdown(item.msToEnd)}
        </Text>
      </View>
    );
  } else if (item.status === "next" && isToday) {
    footer = (
      <Text style={[styles.footerText, { color: c.primary[700] }]}>
        Starts {formatCountdown(item.msToStart)}
      </Text>
    );
  } else if (item.status === "upcoming" && isToday) {
    footer = (
      <Text style={[styles.footerText, { color: v.text }]}>Starts {formatCountdown(item.msToStart)}</Text>
    );
  } else if (item.status === "upcoming" || item.status === "next") {
    footer = (
      <Text style={[styles.footerText, { color: v.text }]}>
        Scheduled for {item.start.toLocaleDateString("en-GB", { weekday: "long" })}
      </Text>
    );
  } else if (item.status === "done") {
    footer = (
      <View style={styles.inline}>
        <CheckFilled width={14} height={14} color={v.icon} />
        <Text style={[styles.footerText, { color: v.text }]}>Completed</Text>
      </View>
    );
  }

  const statusLabel = isToday || item.status === "done" ? v.pill : { ...VARIANTS.upcoming.pill, label: "Scheduled" };

  return (
    <View
      style={[styles.card, v.card, { width }]}
      accessible
      accessibilityLabel={`${item.course_title}, ${item.course_code}. ${statusLabel.label}. ${timeRange} in ${item.hall} with ${item.lecturer}.`}
    >
      <View style={styles.topRow}>
        <Pill {...statusLabel} />
        <Text style={[styles.code, { color: v.text }]}>{item.course_code}</Text>
      </View>

      <Text style={[styles.title, { color: v.title }]} numberOfLines={2}>
        {item.course_title}
      </Text>

      <View style={styles.timeRow}>
        <ClockLine width={16} height={16} color={v.icon} />
        <Text style={[styles.time, { color: v.title }]}>{timeRange}</Text>
        <Text style={[styles.meta, { color: v.text }]}>· {formatDuration(durationMin)}</Text>
      </View>

      <View style={styles.metaRow}>
        <View style={[styles.inline, styles.metaItem]}>
          <UserLine width={15} height={15} color={v.icon} />
          <Text style={[styles.meta, { color: v.text }]} numberOfLines={1}>
            {item.lecturer}
          </Text>
        </View>
        <View style={[styles.inline, styles.metaItemShort]}>
          <Location width={15} height={15} color={v.icon} />
          <Text style={[styles.meta, { color: v.text }]} numberOfLines={1}>
            {item.hall}
          </Text>
        </View>
      </View>

      {footer ? <View style={[styles.divider, item.status === "ongoing" && styles.dividerOnDark]} /> : null}
      {footer}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 16,
    gap: 10,
    minHeight: 196,
  },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  code: { fontFamily: "Poppins_600SemiBold", fontSize: 12, letterSpacing: 0.4 },
  title: { fontFamily: "Poppins_700Bold", fontSize: 17, lineHeight: 24 },
  timeRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  time: { fontFamily: "Poppins_600SemiBold", fontSize: 14 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 16 },
  metaItem: { flexShrink: 1 },
  metaItemShort: { flexShrink: 0, maxWidth: "45%" },
  inline: { flexDirection: "row", alignItems: "center", gap: 6 },
  meta: { fontFamily: "Poppins_500Medium", fontSize: 13, flexShrink: 1 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colorPrimitives.light.colorBorder, marginTop: "auto" },
  dividerOnDark: { backgroundColor: "rgba(255,255,255,0.25)" },
  footer: { gap: 8 },
  footerText: { fontFamily: "Poppins_600SemiBold", fontSize: 13 },
  progressTrack: { height: 6, borderRadius: 6, backgroundColor: "rgba(255,255,255,0.25)", overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 6, backgroundColor: "#ffffff" },
});
