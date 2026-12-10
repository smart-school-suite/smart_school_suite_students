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
import FilterTab from "../../components/ui/FilterTab";
import { EmptyState, QueryError } from "../../components/ui/QueryState";
import { colorPrimitives } from "../../constants/theme";
import { useGetAllNotifications } from "../../hooks/api/notification/useGetAllNotification";
import { useMarkAllNotificationsRead } from "../../hooks/api/notification/useMarkAllNotificationsRead";
import { CATEGORY_LABELS, groupByDay, parseBold, toNotificationList } from "../../utils/notifications";
import { timeAgo } from "../../utils/schedule";

const c = colorPrimitives;

// Icon and soft tint per kind of notification, so the list can be scanned
// by colour before reading.
const CATEGORY_STYLE = {
  result: { Icon: ExamScoreLine, fg: c.fern[700], bg: c.fern[100] },
  exam: { Icon: ExamLine, fg: c.primary[700], bg: c.primary[100] },
  fee: { Icon: TuitionFee, fg: "#9a6700", bg: "#fdefc3" },
  timetable: { Icon: CalendarLine, fg: "#0e7490", bg: c.info[100] },
  event: { Icon: FlagLine, fg: "#6d43c7", bg: "#ebe3fd" },
  election: { Icon: ElectionFilled, fg: c.primary[700], bg: c.primary[100] },
  announcement: { Icon: Announcement, fg: c.primary[700], bg: c.primary[100] },
  general: { Icon: BellLine, fg: c.light.colorTextSecondary, bg: "#e6ecf0" },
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
  const look = CATEGORY_STYLE[item.category] ?? CATEGORY_STYLE.general;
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
  return (
    <View style={{ gap: 20, paddingTop: 8 }}>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <View key={i} style={{ flexDirection: "row", gap: 12 }}>
          <Skeleton colorMode="light" width={40} height={40} radius="round" />
          <View style={{ flex: 1, gap: 8 }}>
            <Skeleton colorMode="light" width="70%" height={14} />
            <Skeleton colorMode="light" width="100%" height={10} />
            <Skeleton colorMode="light" width="85%" height={10} />
          </View>
        </View>
      ))}
    </View>
  );
}

export default function NotificationScreen() {
  const router = useRouter();
  const { data, isLoading, isError, error, refetch, isRefetching } = useGetAllNotifications();
  const markAll = useMarkAllNotificationsRead();
  const [filter, setFilter] = useState("all");
  const now = new Date();

  const all = useMemo(() => toNotificationList(data?.data), [data]);
  const unreadCount = all.filter((n) => !n.read).length;
  const visible = filter === "unread" ? all.filter((n) => !n.read) : all;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const groups = useMemo(() => groupByDay(visible, now), [visible]);

  const subtitle = isLoading
    ? "Loading…"
    : isError
    ? null
    : unreadCount
    ? `${unreadCount} unread`
    : all.length
    ? "You're all caught up"
    : "Nothing yet";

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
        <View style={styles.nav}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace("/Home"))}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={6}
            style={({ pressed }) => [styles.iconBtn, pressed && { backgroundColor: c.primary[50] }]}
          >
            <Back width={24} height={24} color={c.light.colorTextPrimary} />
          </Pressable>

          {unreadCount ? (
            <Pressable
              onPress={() => markAll.mutate()}
              disabled={markAll.isPending}
              accessibilityRole="button"
              accessibilityLabel={`Mark all ${unreadCount} as read`}
              style={({ pressed }) => [styles.markAll, pressed && { backgroundColor: c.primary[50] }]}
            >
              <CheckLine width={16} height={16} color={c.light.colorPrimary} />
              <Text style={styles.markAllText}>Mark all read</Text>
            </Pressable>
          ) : null}
        </View>

        <View style={{ gap: 2 }}>
          <Text style={styles.heading} accessibilityRole="header">
            Notifications
          </Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>

        {all.length ? (
          <View style={styles.tabs} accessibilityRole="tablist">
            <FilterTab label="All" count={all.length} selected={filter === "all"} onPress={() => setFilter("all")} />
            <FilterTab
              label="Unread"
              count={unreadCount}
              selected={filter === "unread"}
              onPress={() => setFilter("unread")}
            />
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
            tintColor={c.light.colorPrimary}
          />
        }
      >
        {body}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#ffffff" },
  top: {
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 14,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: c.light.colorBorder,
  },
  nav: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginLeft: -8 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  markAll: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: c.light.colorBorder,
  },
  markAllText: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.light.colorPrimary },
  heading: { fontFamily: "Poppins_700Bold", fontSize: 28, lineHeight: 38, color: c.light.colorTextPrimary },
  subtitle: { fontFamily: "Poppins_500Medium", fontSize: 14, color: c.light.colorTextSecondary },
  tabs: { flexDirection: "row", gap: 8 },
  list: { paddingHorizontal: 12, paddingTop: 12, paddingBottom: 40, gap: 20, flexGrow: 1 },
  group: { gap: 4 },
  groupTitle: {
    paddingHorizontal: 8,
    paddingBottom: 4,
    fontFamily: "Poppins_600SemiBold",
    fontSize: 13,
    color: c.light.colorTextMuted,
  },
  groupList: { gap: 2 },
  row: { flexDirection: "row", gap: 12, padding: 12, borderRadius: 16 },
  rowUnread: { backgroundColor: c.primary[50] },
  rowPressed: { opacity: 0.8 },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  content: { flex: 1, minWidth: 0, gap: 4 },
  titleRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  title: { flex: 1, fontFamily: "Poppins_600SemiBold", fontSize: 15, lineHeight: 21, color: c.light.colorTextPrimary },
  titleRead: { fontFamily: "Poppins_500Medium", color: c.light.colorTextSecondary },
  unreadDot: { width: 8, height: 8, borderRadius: 4, marginTop: 7, backgroundColor: c.light.colorPrimary },
  body: { fontFamily: "Poppins_400Regular", fontSize: 14, lineHeight: 21, color: c.light.colorTextSecondary },
  bodyBold: { fontFamily: "Poppins_600SemiBold", color: c.light.colorTextPrimary },
  metaRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 4, marginTop: 2 },
  category: { fontFamily: "Poppins_600SemiBold", fontSize: 12 },
  time: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.light.colorTextMuted },
  more: { marginLeft: "auto", fontFamily: "Poppins_600SemiBold", fontSize: 12, color: c.light.colorPrimary },
});
