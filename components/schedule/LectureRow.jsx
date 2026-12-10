import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import Svg, { Line } from "react-native-svg";
import { BookLine } from "../../assets/icons/BookLine";
import { CheckFilled } from "../../assets/icons/CheckFilled";
import { ClockLine } from "../../assets/icons/ClockLine";
import { CupLine } from "../../assets/icons/CupLine";
import { Hash } from "../../assets/icons/Hash";
import { Location } from "../../assets/icons/Location";
import { colorPrimitives } from "../../constants/theme";
import { formatClock, formatCountdown, formatDuration } from "../../utils/schedule";
import { TAG_COLORS } from "../../utils/tagColors";
import { JointPill, lecturerInitials } from "../course/courseParts";
import Pill from "../home/Pill";
import Avatar from "../ui/Avatar";

const c = colorPrimitives;
const red = c.danger;
const fern = c.fern;

// A live lecture keeps the normal card and border (red would feel urgent);
// only its Live tag says so, and its progress runs in calm fern green. The
// next one is outlined in primary; finished ones fade.
const STATUS = {
  ongoing: { accent: fern[500], border: c.light.colorBorder, pill: { label: "Live", color: red[700], backgroundColor: red[50], live: true } },
  next: { accent: c.light.colorPrimary, border: c.primary[200], pill: { label: "Up next", color: c.primary[700], backgroundColor: c.primary[50] } },
  upcoming: { accent: c.light.colorTextMuted, border: c.light.colorBorder, pill: null },
  done: { accent: c.light.colorBorder, border: c.light.colorBorder, pill: { label: "Done", color: c.light.colorTextMuted, backgroundColor: c.light.colorSurface } },
};

// Rows slide in one after the other when a day opens.
const entering = (index) => FadeInDown.delay(Math.min(index, 8) * 55).duration(320);

/** "10:00 AM" -> ["10:00", "AM"], so the time column can stay narrow. */
const clockParts = (date) => {
  const [time, period] = formatClock(date).split(" ");
  return { time, period };
};

function Time({ date, strong, color }) {
  const { time, period } = clockParts(date);
  return (
    <View style={styles.time}>
      <Text style={[strong ? styles.timeStrong : styles.timeSoft, { color }]} numberOfLines={1} maxFontSizeMultiplier={1.3}>
        {time}
      </Text>
      <Text style={styles.period} numberOfLines={1} maxFontSizeMultiplier={1.3}>
        {period}
      </Text>
    </View>
  );
}

/** A dashed line that stretches to whatever height the row takes. */
function Dashes({ color }) {
  return (
    <View style={styles.dashes}>
      {/* Absolutely placed, so the line takes the row's height instead of setting it. */}
      <View style={StyleSheet.absoluteFill}>
        <Svg width={2} height="100%">
          <Line x1={1} y1={0} x2={1} y2="100%" stroke={color} strokeWidth={1.5} strokeDasharray="3 4" strokeLinecap="round" />
        </Svg>
      </View>
    </View>
  );
}

/** "Ends in 25 min" / "Starts in 40 min", only for today. */
function Countdown({ item, status }) {
  if (status === "ongoing") return <Text style={[styles.countdown, { color: fern[700] }]}>Ends {formatCountdown(item.msToEnd)}</Text>;
  if (status === "next") return <Text style={[styles.countdown, { color: c.primary[700] }]}>Starts {formatCountdown(item.msToStart)}</Text>;
  return null;
}

/**
 * One lecture: its times down the left with a dashed line between them, and
 * the lecture in a card. `item` comes from getDaySchedule; statuses only show
 * for today. Long names wrap or truncate; nothing pushes the layout out.
 */
export function LectureRow({ item, index = 0, isToday, onPress }) {
  const status = isToday ? item.status : "upcoming";
  const v = STATUS[status] ?? STATUS.upcoming;
  const done = status === "done";
  const fg = done ? c.light.colorTextMuted : c.light.colorTextPrimary;
  const sub = done ? c.light.colorTextMuted : c.light.colorTextSecondary;
  const live = status === "ongoing";

  return (
    <Animated.View entering={entering(index)} style={styles.row}>
      <View style={styles.rail}>
        <Time date={item.start} strong color={fg} />
        <Dashes color={live ? fern[200] : c.light.colorBorder} />
        <Time date={item.end} color={c.light.colorTextMuted} />
      </View>

      <Pressable
        onPress={onPress}
        accessibilityRole={Platform.OS === "web" ? undefined : "button"}
        accessibilityLabel={`${item.course_title}${item.is_joint ? ", joint course" : ""}, ${formatClock(item.start)} to ${formatClock(item.end)}${item.hall_name ? ` in ${item.hall_name}` : ""}${item.teacher_name ? `, with ${item.teacher_name}` : ""}`}
        accessibilityHint="Shows the lecture details"
        style={({ pressed }) => [
          styles.card,
          { borderColor: v.border, borderWidth: status === "next" ? 1.5 : 1 },
          done && styles.cardDone,
          pressed && styles.cardPressed,
        ]}
      >
        <View style={styles.topRow}>
          <View style={styles.tags}>
            {item.types?.map((t) => (
              <Pill key={t.id} label={t.label} color={done ? c.light.colorTextMuted : t.color} backgroundColor={done ? c.light.colorSurface : t.backgroundColor} />
            ))}
            {item.isLab ? <Pill label="Lab" color={TAG_COLORS.slate.color} backgroundColor={TAG_COLORS.slate.backgroundColor} /> : null}
            {item.is_joint ? <JointPill /> : null}
          </View>
          {isToday && v.pill ? (
            <Pill
              {...v.pill}
              icon={done ? <CheckFilled width={12} height={12} color={c.light.colorTextMuted} /> : null}
              style={styles.status}
            />
          ) : null}
        </View>

        <Text style={[styles.title, { color: fg }]} numberOfLines={2}>
          {item.course_title}
        </Text>

        <View style={styles.meta}>
          {item.course_code ? (
            <View style={styles.inline}>
              <Hash width={16} height={16} color={sub} style={styles.icon} />
              <Text style={[styles.metaText, { color: sub }]} numberOfLines={1}>
                {item.course_code}
              </Text>
            </View>
          ) : null}
          {item.hall_name ? (
            <View style={[styles.inline, styles.shrink]}>
              <Location width={16} height={16} color={sub} style={styles.icon} />
              <Text style={[styles.metaText, { color: sub }]} numberOfLines={1}>
                {item.hall_name}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.footer}>
          {item.teacher_name ? (
            <View style={[styles.inline, styles.shrink, styles.grow]}>
              <Avatar
                sources={item.teacher_avatar ? [item.teacher_avatar] : []}
                initials={lecturerInitials(item.teacher_name)}
                size={30}
                accessibilityLabel={item.teacher_name}
              />
              <Text style={[styles.teacher, { color: fg }]} numberOfLines={1}>
                {item.teacher_name}
              </Text>
            </View>
          ) : (
            <View style={styles.grow} />
          )}
          <View style={styles.inline}>
            <ClockLine width={16} height={16} color={sub} style={styles.icon} />
            <Text style={[styles.metaText, { color: sub }]} numberOfLines={1}>
              {formatDuration(item.minutes)}
            </Text>
          </View>
        </View>

        {isToday && (live || status === "next") ? (
          <View style={styles.progressRow}>
            <Countdown item={item} status={status} />
            {live ? (
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${Math.round((item.progress ?? 0) * 100)}%` }]} />
              </View>
            ) : null}
          </View>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

// Breaks are a warm, solid card (time off); free periods a quiet dashed one
// (no class, the time is the student's own).
const GAP_TONES = {
  break: {
    title: "Break",
    Icon: CupLine,
    card: { backgroundColor: "#fff8ec", borderColor: "#fbe3bd", borderStyle: "solid" },
    tile: "#fdecd0",
    icon: "#b45309",
    rail: "#f6d4a0",
    hint: null,
  },
  free: {
    title: "Free period",
    Icon: BookLine,
    card: { backgroundColor: TAG_COLORS.slate.backgroundColor, borderColor: "#cbd5e1", borderStyle: "dashed" },
    tile: "#eef2f6",
    icon: TAG_COLORS.slate.color,
    rail: "#cbd5e1",
    hint: "No class scheduled",
  },
};

/** Where `now` sits against a break or free period: before, during or after. */
const gapStatus = (item, now, isToday) => {
  if (!isToday || !now) return "upcoming";
  if (now >= item.end) return "done";
  if (now >= item.start) return "ongoing";
  return "upcoming";
};

/**
 * A break or a free period between lectures: an icon, what it is, how long
 * it lasts and when it ends. Today, the one under way says "Now" and counts
 * down; those already over fade.
 */
function GapRow({ kind, item, index = 0, now, isToday }) {
  const tone = GAP_TONES[kind];
  const status = gapStatus(item, now, isToday);
  const live = status === "ongoing";
  const done = status === "done";
  // Non-breaking spaces keep "until 1:00 PM" together when the line wraps.
  const until = `until ${formatClock(item.end).replace(" ", " ")}`;
  const detail = live ? `Ends ${formatCountdown(item.end - now)}` : `${formatDuration(item.minutes)} · ${until}`;

  return (
    <Animated.View entering={entering(index)} style={styles.row}>
      <View style={styles.rail}>
        <Time date={item.start} color={done ? c.light.colorTextMuted : c.light.colorTextSecondary} />
        <Dashes color={done ? c.light.colorBorder : tone.rail} />
        <Time date={item.end} color={c.light.colorTextMuted} />
      </View>
      <View
        style={[styles.gap, tone.card, done && styles.gapDone]}
        accessible
        accessibilityLabel={`${tone.title}, ${formatDuration(item.minutes)}, ${formatClock(item.start)} to ${formatClock(item.end)}${live ? ", now" : ""}`}
      >
        <View style={[styles.gapTile, { backgroundColor: tone.tile }]}>
          <tone.Icon width={20} height={20} color={tone.icon} />
        </View>
        <View style={styles.gapBody}>
          <Text style={styles.gapTitle} numberOfLines={1}>
            {tone.title}
          </Text>
          <Text style={[styles.gapDetail, live && { color: tone.icon }]} numberOfLines={2}>
            {detail}
          </Text>
          {tone.hint && !live && !done ? (
            <Text style={styles.gapHint} numberOfLines={1}>
              {tone.hint}
            </Text>
          ) : null}
        </View>
        {live ? <Pill label="Now" color={tone.icon} backgroundColor="#ffffff" style={styles.status} /> : null}
      </View>
    </Animated.View>
  );
}

/** A break between lectures. */
export const BreakRow = (props) => <GapRow kind="break" {...props} />;

/** Time with no class: a gap between lectures, or a free slot. */
export const FreeRow = (props) => <GapRow kind="free" {...props} />;

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 10 },
  rail: { width: 50, alignItems: "center", paddingVertical: 6 },
  time: { alignItems: "center" },
  timeStrong: { fontFamily: "Poppins_600SemiBold", fontSize: 13, lineHeight: 18 },
  timeSoft: { fontFamily: "Poppins_500Medium", fontSize: 12, lineHeight: 17 },
  period: { fontFamily: "Poppins_500Medium", fontSize: 10, lineHeight: 13, color: c.light.colorTextMuted },
  dashes: { flex: 1, minHeight: 16, width: 2, marginVertical: 6 },
  card: {
    flex: 1,
    minWidth: 0,
    gap: 10,
    padding: 14,
    borderRadius: 20,
    backgroundColor: "#ffffff",
  },
  cardDone: { backgroundColor: c.light.colorSurface },
  cardPressed: { backgroundColor: c.primary[50] },
  topRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  tags: { flex: 1, flexDirection: "row", flexWrap: "wrap", gap: 6 },
  status: { flexShrink: 0 },
  title: { fontFamily: "Poppins_600SemiBold", fontSize: 16, lineHeight: 22 },
  meta: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 14, rowGap: 6 },
  icon: { flexShrink: 0 },
  inline: { flexDirection: "row", alignItems: "center", gap: 6 },
  shrink: { flexShrink: 1, minWidth: 0 },
  grow: { flex: 1 },
  metaText: { fontFamily: "Poppins_500Medium", fontSize: 12, flexShrink: 1 },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: c.light.colorBorder,
  },
  teacher: { fontFamily: "Poppins_500Medium", fontSize: 13, flexShrink: 1 },
  progressRow: { gap: 6 },
  countdown: { fontFamily: "Poppins_600SemiBold", fontSize: 12 },
  track: { height: 4, borderRadius: 2, backgroundColor: fern[100], overflow: "hidden" },
  fill: { height: 4, borderRadius: 2, backgroundColor: fern[500] },
  gap: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 64,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 1,
  },
  gapDone: { opacity: 0.55 },
  gapTile: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  gapBody: { flex: 1, minWidth: 0, gap: 1 },
  gapTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 14, lineHeight: 20, color: c.light.colorTextPrimary },
  gapDetail: { fontFamily: "Poppins_500Medium", fontSize: 12, lineHeight: 17, color: c.light.colorTextSecondary },
  gapHint: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 17, color: c.light.colorTextMuted },
});
