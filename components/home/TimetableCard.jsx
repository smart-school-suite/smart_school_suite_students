import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { CheckFilled } from "../../assets/icons/CheckFilled";
import { colorPrimitives } from "../../constants/theme";
import { formatClock, formatCountdown, formatDuration } from "../../utils/schedule";
import { JointPill, lecturerInitials } from "../course/courseParts";
import Avatar from "../ui/Avatar";
import Pill from "./Pill";

const c = colorPrimitives;
const red = c.danger;
const fern = c.fern;

// The "Up next" bar fills over the last hour before a lecture starts.
const NEXT_WINDOW_MS = 60 * 60 * 1000;

// As on the Schedule: every card is white, a live lecture keeps the normal
// border and says so with its Live tag and a calm fern progress bar, the
// next one has a soft primary outline, and finished ones fade.
const VARIANTS = {
  ongoing: {
    border: c.light.colorBorder,
    pill: { label: "Live", color: red[700], backgroundColor: red[50], live: true },
  },
  next: {
    border: c.primary[200],
    pill: { label: "Up next", color: c.primary[700], backgroundColor: c.primary[50] },
  },
  upcoming: {
    border: c.light.colorBorder,
    pill: { label: "Later", color: c.light.colorTextSecondary, backgroundColor: "#eef2f5" },
  },
  done: {
    border: c.light.colorBorder,
    pill: { label: "Done", color: c.light.colorTextMuted, backgroundColor: "#eef1f3" },
  },
};

/** The thin bar under a live or next lecture: `value` is 0..1 filled. */
function Bar({ value, fill, track, label }) {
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
  const status = isToday ? item.status : item.status === "done" ? "done" : "upcoming";
  const v = VARIANTS[status] ?? VARIANTS.upcoming;
  const done = status === "done";
  const live = status === "ongoing";
  const next = status === "next";
  const fg = done ? c.light.colorTextMuted : c.light.colorTextPrimary;
  const sub = done ? c.light.colorTextMuted : c.light.colorTextSecondary;
  const time = `${formatClock(item.start)} – ${formatClock(item.end)}`.replace(/ (AM|PM)/g, " $1");
  const pill = isToday || done ? v.pill : { ...VARIANTS.upcoming.pill, label: "Scheduled" };

  let footer = null;
  if (live) {
    footer = (
      <View style={styles.progress}>
        <Text style={[styles.countdown, { color: fern[700] }]} numberOfLines={1}>
          Ends {formatCountdown(item.msToEnd)}
        </Text>
        <Bar value={item.progress} fill={fern[500]} track={fern[100]} label="Lecture progress" />
      </View>
    );
  } else if (next) {
    footer = (
      <View style={styles.progress}>
        <Text style={[styles.countdown, { color: c.primary[700] }]} numberOfLines={1}>
          Starts {formatCountdown(item.msToStart)}
        </Text>
        <Bar
          value={1 - Math.min(1, item.msToStart / NEXT_WINDOW_MS)}
          fill={c.light.colorPrimary}
          track={c.primary[100]}
          label="Time until the lecture starts"
        />
      </View>
    );
  } else if (done && isToday) {
    footer = (
      <View style={styles.inline}>
        <CheckFilled width={14} height={14} color={c.light.colorTextMuted} />
        <Text style={[styles.countdown, { color: c.light.colorTextMuted }]}>Completed</Text>
      </View>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={Platform.OS === "web" ? undefined : "button"}
      accessibilityLabel={`${item.course_title}${item.is_joint ? ", joint course" : ""}. ${pill.label}. ${formatClock(item.start)} to ${formatClock(item.end)}${item.hall_name ? ` in ${item.hall_name}` : ""}${item.teacher_name ? `, with ${item.teacher_name}` : ""}.`}
      accessibilityHint="Shows the lecture details"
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
            icon={done && isToday ? <CheckFilled width={12} height={12} color={c.light.colorTextMuted} /> : null}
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

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 8,
  },
  cardDone: { backgroundColor: c.light.colorSurface },
  cardPressed: { backgroundColor: c.primary[50] },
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
