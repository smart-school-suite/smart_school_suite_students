import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { CheckFilled } from "../../assets/icons/CheckFilled";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { formatClock, formatCountdown, formatDuration } from "../../utils/schedule";
import { JointPill, lecturerInitials } from "../course/courseParts";
import Avatar from "../ui/Avatar";
import Pill from "./Pill";
import { t } from "../../i18n/t";

// The "Up next" bar fills over the last hour before a lecture starts.
const NEXT_WINDOW_MS = 60 * 60 * 1000;

// As on the Schedule: every card is white, a live lecture keeps the normal
// border and says so with its Live tag and a calm fern progress bar, the
// next one has a soft primary outline, and finished ones fade.
const variants = (p) => ({
  ongoing: {
    border: p.border,
    pill: { label: t("Live"), color: p.liveText, backgroundColor: p.liveSoft, live: true },
  },
  next: {
    border: p.primaryBorder,
    pill: { label: t("Up next"), color: p.primaryText, backgroundColor: p.primarySoft },
  },
  upcoming: {
    border: p.border,
    pill: { label: t("Later"), color: p.textSecondary, backgroundColor: p.chip },
  },
  done: {
    border: p.border,
    pill: { label: t("Done"), color: p.textMuted, backgroundColor: p.chipMuted },
  },
});

/** The thin bar under a live or next lecture: `value` is 0..1 filled. */
function Bar({ value, fill, track, label }) {
  const styles = useThemedStyles(makeStyles);
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <View
      style={[styles.track, { backgroundColor: track }]}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: pct }}
    >
      <View style={[styles.fill, { width: `${pct}%`, backgroundColor: fill }]} />
    </View>
  );
}

/**
 * One lecture on the Home timetable, compact like the Schedule's cards:
 * status and Joint tags, the course, its time and hall on one line, and the
 * lecturer. Only today shows live statuses and countdowns. `item` comes
 * from getDaySchedule; tapping opens the lecture details.
 */
export default function TimetableCard({ item, width, isToday = true, onPress }) {
  const p = useColors();
  const styles = useThemedStyles(makeStyles);
  const VARIANTS = variants(p);
  const status = isToday ? item.status : item.status === "done" ? "done" : "upcoming";
  const v = VARIANTS[status] ?? VARIANTS.upcoming;
  const done = status === "done";
  const live = status === "ongoing";
  const next = status === "next";
  const fg = done ? p.textMuted : p.textPrimary;
  const sub = done ? p.textMuted : p.textSecondary;
  const time = `${formatClock(item.start)} – ${formatClock(item.end)}`.replace(/ (AM|PM)/g, " $1");
  const pill = isToday || done ? v.pill : { ...VARIANTS.upcoming.pill, label: t("Scheduled") };

  let footer = null;
  if (live) {
    footer = (
      <View style={styles.progress}>
        <Text style={[styles.countdown, { color: p.successText }]} numberOfLines={1}>{t("Ends {0}", [formatCountdown(item.msToEnd)])}</Text>
        <Bar value={item.progress} fill={p.success} track={p.successTrack} label={t("Lecture progress")} />
      </View>
    );
  } else if (next) {
    footer = (
      <View style={styles.progress}>
        <Text style={[styles.countdown, { color: p.primaryText }]} numberOfLines={1}>{t("Starts {0}", [formatCountdown(item.msToStart)])}</Text>
        <Bar
          value={1 - Math.min(1, item.msToStart / NEXT_WINDOW_MS)}
          fill={p.primary}
          track={p.primaryTrack}
          label={t("Time until the lecture starts")}
        />
      </View>
    );
  } else if (done && isToday) {
    footer = (
      <View style={styles.inline}>
        <CheckFilled width={14} height={14} color={p.textMuted} />
        <Text style={[styles.countdown, { color: p.textMuted }]}>{t("Completed")}</Text>
      </View>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={Platform.OS === "web" ? undefined : "button"}
      accessibilityLabel={`${item.course_title}${item.is_joint ? t(", joint course") : ""}. ${pill.label}. ${t("{0} to {1}", [formatClock(item.start), formatClock(item.end)])}${item.hall_name ? t(" in {0}", [item.hall_name]) : ""}${item.teacher_name ? t(", with {0}", [item.teacher_name]) : ""}.`}
      accessibilityHint={t("Shows the lecture details")}
      style={({ pressed }) => [
        styles.card,
        { width, borderColor: v.border, borderWidth: next && isToday ? 1.5 : 1 },
        done && styles.cardDone,
        pressed && styles.cardPressed,
      ]}
    >
      <View style={styles.topRow}>
        <View style={styles.tags}>
          <Pill
            {...pill}
            icon={done && isToday ? <CheckFilled width={12} height={12} color={p.textMuted} /> : null}
          />
          {item.is_joint ? <JointPill /> : null}
        </View>
        {item.course_code ? (
          <Text style={[styles.code, { color: sub }]} numberOfLines={1}>
            {item.course_code}
          </Text>
        ) : null}
      </View>

      <Text style={[styles.title, { color: fg }]} numberOfLines={2}>
        {item.course_title}
      </Text>

      <Text style={[styles.when, { color: sub }]} numberOfLines={1}>
        <Text style={[styles.time, { color: fg }]}>{time}</Text>
        {item.hall_name ? ` · ${item.hall_name}` : ""}
      </Text>

      <View style={styles.footerRow}>
        {item.teacher_name ? (
          <View style={[styles.inline, styles.grow]}>
            <Avatar
              sources={item.teacher_avatar ? [item.teacher_avatar] : []}
              initials={lecturerInitials(item.teacher_name)}
              size={26}
              accessibilityLabel={item.teacher_name}
            />
            <Text style={[styles.teacher, { color: sub }]} numberOfLines={1}>
              {item.teacher_name}
            </Text>
          </View>
        ) : (
          <View style={styles.grow} />
        )}
        <Text style={[styles.duration, { color: sub }]} numberOfLines={1}>
          {formatDuration((item.end - item.start) / 60000)}
        </Text>
      </View>

      {footer}
    </Pressable>
  );
}

const makeStyles = (p) =>
  StyleSheet.create({
  card: {
    backgroundColor: p.card,
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 8,
  },
  cardDone: { backgroundColor: p.cardMuted },
  cardPressed: { backgroundColor: p.scheme === "dark" ? "#1f1f23" : p.pressed },
  topRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  tags: { flex: 1, flexDirection: "row", flexWrap: "wrap", gap: 6 },
  code: { fontFamily: "Poppins_600SemiBold", fontSize: 12, letterSpacing: 0.4, flexShrink: 0 },
  title: { fontFamily: "Poppins_600SemiBold", fontSize: 16, lineHeight: 22 },
  when: { fontFamily: "Poppins_500Medium", fontSize: 13 },
  time: { fontFamily: "Poppins_600SemiBold", fontSize: 13 },
  footerRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 2 },
  inline: { flexDirection: "row", alignItems: "center", gap: 8, minWidth: 0 },
  grow: { flex: 1 },
  teacher: { fontFamily: "Poppins_500Medium", fontSize: 13, flexShrink: 1 },
  duration: { fontFamily: "Poppins_500Medium", fontSize: 12, flexShrink: 0 },
  progress: { gap: 6, paddingTop: 2 },
  countdown: { fontFamily: "Poppins_600SemiBold", fontSize: 12 },
  track: { height: 4, borderRadius: 2, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 2 },
  });
