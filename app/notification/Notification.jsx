import { useRouter } from "expo-router";
import { Skeleton } from "moti/skeleton";
import { memo, useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown, LinearTransition } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { Announcement } from "../../assets/icons/Announcement";
import { Back } from "../../assets/icons/Back";
import { BellLine } from "../../assets/icons/BellLine";
import { CalendarLine } from "../../assets/icons/CalendarLine";
import { CheckLine } from "../../assets/icons/CheckLine";
import { ElectionFilled } from "../../assets/icons/ElectionFilled";
import { ExamLine } from "../../assets/icons/ExamLine";
import { ExamScoreLine } from "../../assets/icons/ExamScoreLine";
import { FlagLine } from "../../assets/icons/FlagLine";
import { TuitionFee } from "../../assets/icons/TuitionFeeLine";
import SegmentedControl from "../../components/ui/SegmentedControl";
import { EmptyState, QueryError } from "../../components/ui/QueryState";
import { useGetAllNotifications } from "../../hooks/api/notification/useGetAllNotification";
import { useMarkAllNotificationsRead } from "../../hooks/api/notification/useMarkAllNotificationsRead";
import { CATEGORY_LABELS, groupByDay, parseBold, toNotificationList } from "../../utils/notifications";
import { colorPrimitives as cp } from "../../constants/theme";
import { softTone } from "../../theme/palette";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { useStatusBarFor } from "../../theme/useStatusBarFor";
import { timeAgo } from "../../utils/schedule";

// Icon and soft tint per kind of notification, so the list can be scanned
// by colour before reading. On a dark page the tints are lifted to stay
// readable (see softTone).
const CATEGORY_STYLE = {
  result: { Icon: ExamScoreLine, fg: cp.fern[700], bg: cp.fern[100] },
  exam: { Icon: ExamLine, fg: cp.primary[700], bg: cp.primary[100] },
  fee: { Icon: TuitionFee, fg: "#9a6700", bg: "#fdefc3" },
  timetable: { Icon: CalendarLine, fg: "#0e7490", bg: cp.info[100] },
  event: { Icon: FlagLine, fg: "#6d43c7", bg: "#ebe3fd" },
  election: { Icon: ElectionFilled, fg: cp.primary[700], bg: cp.primary[100] },
  announcement: { Icon: Announcement, fg: cp.primary[700], bg: cp.primary[100] },
  general: { Icon: BellLine, fg: cp.light.colorTextSecondary, bg: "#e6ecf0" },
};

const categoryLook = (category, palette) => {
  const base = CATEGORY_STYLE[category] ?? CATEGORY_STYLE.general;
  const tone = softTone(base.fg, base.bg, palette);
  return { Icon: base.Icon, fg: tone.color, bg: tone.backgroundColor };
};

function RichText({ text, style, boldStyle, numberOfLines }) {
  return (
    <Text style={style} numberOfLines={numberOfLines}>
      {parseBold(text).map((part, i) =>
        part.bold ? (
          <Text key={i} style={boldStyle}>
            {part.text}
          </Text>
        ) : (
          part.text
        )
      )}
    </Text>
  );
}

const NotificationRow = memo(function NotificationRow({ item, now, index }) {
  const [expanded, setExpanded] = useState(false);
  const palette = useColors();
  const styles = useThemedStyles(makeStyles);
  const look = categoryLook(item.category, palette);
  const { Icon } = look;
  const when = item.createdAt ? timeAgo(item.createdAt, now) : "";
  const long = item.body.length > 120;

  return (
    <Animated.View entering={FadeInDown.duration(260).delay(Math.min(index, 8) * 35)} layout={LinearTransition}>
      <Pressable
        onPress={long ? () => setExpanded((v) => !v) : undefined}
        disabled={!long}
        accessibilityRole={long ? "button" : undefined}
        accessibilityState={long ? { expanded } : undefined}
        accessibilityLabel={`${item.read ? "" : "Unread. "}${CATEGORY_LABELS[item.category]}. ${
          item.title
        }. ${item.body.replace(/\*\*/g, "")}. ${when}`}
        style={({ pressed }) => [styles.row, !item.read && styles.rowUnread, pressed && styles.rowPressed]}
      >
        <View style={[styles.icon, { backgroundColor: look.bg }]}>
          <Icon width={20} height={20} color={look.fg} />
        </View>

        <View style={styles.content}>
          <View style={styles.titleRow}>
            <Text style={[styles.title, item.read && styles.titleRead]} numberOfLines={2}>
              {item.title}
            </Text>
            {!item.read ? <View style={styles.unreadDot} /> : null}
          </View>
          {item.body ? (
            <RichText
              text={item.body}
              style={styles.body}
              boldStyle={styles.bodyBold}
              numberOfLines={expanded ? undefined : 3}
            />
          ) : null}
          <View style={styles.metaRow}>
            <Text style={[styles.category, { color: look.fg }]}>{CATEGORY_LABELS[item.category]}</Text>
            {when ? <Text style={styles.time}>· {when}</Text> : null}
            {long ? <Text style={styles.more}>{expanded ? "Show less" : "Show more"}</Text> : null}
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
});

function LoadingList() {
  const mode = useColors().scheme;
  return (
    <View style={{ gap: 20, paddingTop: 8 }}>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <View key={i} style={{ flexDirection: "row", gap: 12 }}>
          <Skeleton colorMode={mode} width={40} height={40} radius="round" />
          <View style={{ flex: 1, gap: 8 }}>
            <Skeleton colorMode={mode} width="70%" height={14} />
            <Skeleton colorMode={mode} width="100%" height={10} />
            <Skeleton colorMode={mode} width="85%" height={10} />
          </View>
        </View>
      ))}
    </View>
  );
}

/** Notifications follow the student's dark mode choice. */
export default function NotificationScreen() {
  return (
    <ThemeScope>
      <NotificationContent />
    </ThemeScope>
  );
}

function NotificationContent() {
  const router = useRouter();
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  useStatusBarFor(c);
  const { data, isLoading, isError, error, refetch, isRefetching } = useGetAllNotifications();
  const markAll = useMarkAllNotificationsRead();
  const [filter, setFilter] = useState("all");
  const now = new Date();

  const all = useMemo(() => toNotificationList(data?.data), [data]);
  const unreadCount = all.filter((n) => !n.read).length;
  const visible = filter === "unread" ? all.filter((n) => !n.read) : all;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const groups = useMemo(() => groupByDay(visible, now), [visible]);

  const summary = unreadCount
    ? `${unreadCount} unread`
    : all.length
    ? "You're all caught up"
    : null;

  let body;
  if (isLoading) body = <LoadingList />;
  else if (isError) body = <QueryError error={error} onRetry={refetch} />;
  else if (!visible.length)
    body =
      filter === "unread" && all.length ? (
        <EmptyState
          mascot="happy"
          title="You're all caught up"
          message="No unread notifications. Older ones are under All."
        />
      ) : (
        <EmptyState
          mascot="happy"
          title="No notifications yet"
          message="Results, exam timetables, fee updates and school news will show up here."
        />
      );
  else
    body = groups.map((group) => (
      <View key={group.title} style={styles.group}>
        <Text style={styles.groupTitle} accessibilityRole="header">
          {group.title}
        </Text>
        <View style={styles.groupList}>
          {group.items.map((item, i) => (
            <NotificationRow key={item.id} item={item} now={now} index={i} />
          ))}
        </View>
      </View>
    ));

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <View style={styles.top}>
        {/* As in Settings: the title is centred on the screen and the back
            chevron sits at the left edge of the same row. */}
        <View style={styles.header}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace("/Home"))}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={12}
            style={styles.back}
          >
            <Back width={22} height={22} color={c.textPrimary} />
          </Pressable>
          <Text style={styles.heading} accessibilityRole="header">
            Notifications
          </Text>
        </View>

        {all.length ? (
          <SegmentedControl
            accessibilityLabel="Show notifications"
            value={filter}
            onChange={setFilter}
            segments={[
              { id: "all", label: "All", count: all.length },
              { id: "unread", label: "Unread", count: unreadCount },
            ]}
          />
        ) : null}

        {summary ? (
          <View style={styles.summaryRow}>
            <Text style={styles.summary}>{summary}</Text>
            {unreadCount ? (
              <Pressable
                onPress={() => markAll.mutate()}
                disabled={markAll.isPending}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={`Mark all ${unreadCount} as read`}
                style={({ pressed }) => [styles.markAll, pressed && { backgroundColor: c.pressed }]}
              >
                <CheckLine width={16} height={16} color={styles.markAllText.color} />
                <Text style={styles.markAllText}>Mark all as read</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching && !isLoading}
            onRefresh={refetch}
            tintColor={c.primary}
            colors={[c.primary]}
            progressBackgroundColor={c.card}
          />
        }
      >
        {body}
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    top: {
      paddingHorizontal: 20,
      paddingTop: 10,
      paddingBottom: 12,
      gap: 14,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    header: { minHeight: 44, justifyContent: "center" },
    back: { position: "absolute", left: 0, zIndex: 1, padding: 4, marginLeft: -4 },
    heading: { fontFamily: "Poppins_700Bold", fontSize: 20, lineHeight: 28, color: c.textPrimary, textAlign: "center" },
    summaryRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 32 },
    summary: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.textSecondary },
    markAll: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingVertical: 6,
      paddingHorizontal: 10,
      marginRight: -10,
      borderRadius: 999,
    },
    markAllText: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.scheme === "dark" ? c.primaryText : c.primary },
    list: { paddingHorizontal: 12, paddingTop: 12, paddingBottom: 40, gap: 20, flexGrow: 1 },
    group: { gap: 4 },
    groupTitle: {
      paddingHorizontal: 8,
      paddingBottom: 4,
      fontFamily: "Poppins_600SemiBold",
      fontSize: 13,
      color: c.scheme === "dark" ? c.textSecondary : c.textMuted,
    },
    groupList: { gap: 2 },
    row: { flexDirection: "row", gap: 12, padding: 12, borderRadius: 16 },
    rowUnread: { backgroundColor: c.primarySoft },
    rowPressed: { opacity: 0.8 },
    icon: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
    content: { flex: 1, minWidth: 0, gap: 4 },
    titleRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
    title: { flex: 1, fontFamily: "Poppins_600SemiBold", fontSize: 15, lineHeight: 21, color: c.textPrimary },
    titleRead: { fontFamily: "Poppins_500Medium", color: c.textSecondary },
    unreadDot: { width: 8, height: 8, borderRadius: 4, marginTop: 7, backgroundColor: c.primary },
    body: { fontFamily: "Poppins_400Regular", fontSize: 14, lineHeight: 21, color: c.textSecondary },
    bodyBold: { fontFamily: "Poppins_600SemiBold", color: c.textPrimary },
    metaRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 4, marginTop: 2 },
    category: { fontFamily: "Poppins_600SemiBold", fontSize: 12 },
    time: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.scheme === "dark" ? c.textSecondary : c.textMuted },
    more: { marginLeft: "auto", fontFamily: "Poppins_600SemiBold", fontSize: 12, color: c.scheme === "dark" ? c.primaryText : c.primary },
  });
