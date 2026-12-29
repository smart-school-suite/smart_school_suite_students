import { useRouter } from "expo-router";
import { Skeleton } from "moti/skeleton";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, RefreshControl, ScrollView, SectionList, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import { useSelector } from "react-redux";
import Animated, { FadeInDown, LinearTransition } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { Announcement } from "../../assets/icons/Announcement";
import { Back } from "../../assets/icons/Back";
import { BellLine } from "../../assets/icons/BellLine";
import { CalendarLine } from "../../assets/icons/CalendarLine";
import { ElectionFilled } from "../../assets/icons/ElectionFilled";
import { ExamLine } from "../../assets/icons/ExamLine";
import { ExamScoreLine } from "../../assets/icons/ExamScoreLine";
import { FlagLine } from "../../assets/icons/FlagLine";
import { TuitionFee } from "../../assets/icons/TuitionFeeLine";
import SegmentedControl from "../../components/ui/SegmentedControl";
import { EmptyState, QueryError } from "../../components/ui/QueryState";
import { useGetAllNotifications } from "../../hooks/api/notification/useGetAllNotification";
import { useMarkAllNotificationsRead } from "../../hooks/api/notification/useMarkAllNotificationsRead";
import { useMarkNotificationsRead } from "../../hooks/api/notification/useMarkNotificationsRead";
import { useMarkAnnouncementSeen, useStudentAnnouncements } from "../../hooks/api/announcement/useStudentAnnouncements";
import { useOpenFromLink } from "../../hooks/useOpenFromLink";
import { DEFAULT_ROUTE, routeForNotification, splitRoute } from "../../services/push/payload";
import { toAnnouncements } from "../../utils/homeData";
import { CATEGORY_LABELS, actionLabel, groupByDay, parseBold, toNotificationList } from "../../utils/notifications";
import { colorPrimitives as cp } from "../../constants/theme";
import { softTone } from "../../theme/palette";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { useStatusBarFor } from "../../theme/useStatusBarFor";
import { timeAgo } from "../../utils/schedule";
import { t } from "../../i18n/t";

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

// A flat row: no card or fill. Unread ones say so with a dot and a bolder
// title, and rows are split by hairlines that start where the text does.
// A tap opens what the notification is about (`onOpen`); one about nothing
// in particular shows its whole text instead, when it is long.
const NotificationRow = memo(function NotificationRow({ item, now, index, last, onOpen }) {
  const [expanded, setExpanded] = useState(false);
  const palette = useColors();
  const styles = useThemedStyles(makeStyles);
  const look = categoryLook(item.category, palette);
  const { Icon } = look;
  const when = item.createdAt ? timeAgo(item.createdAt, now) : "";
  const long = item.body.length > 120;
  const opens = item.route !== DEFAULT_ROUTE;

  return (
    <Animated.View entering={FadeInDown.duration(260).delay(Math.min(index, 8) * 35)} layout={LinearTransition}>
      <Pressable
        onPress={() => {
          onOpen(item);
          if (!opens && long) setExpanded((v) => !v);
        }}
        accessibilityRole={opens || long ? "button" : undefined}
        accessibilityState={!opens && long ? { expanded } : undefined}
        accessibilityHint={opens ? actionLabel(item.route) : undefined}
        accessibilityLabel={`${item.read ? "" : t("Unread. ")}${CATEGORY_LABELS[item.category]}. ${
          item.title
        }. ${item.body.replace(/\*\*/g, "")}. ${when}`}
        style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      >
        <View style={[styles.icon, { backgroundColor: look.bg }]}>
          <Icon width={20} height={20} color={look.fg} />
        </View>

        <View style={[styles.content, !last && styles.divider]}>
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
            {opens ? (
              <Text style={styles.more}>{actionLabel(item.route)}</Text>
            ) : long ? (
              <Text style={styles.more}>{expanded ? t("Show less") : t("Show more")}</Text>
            ) : null}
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
  const markRead = useMarkNotificationsRead();
  const [filter, setFilter] = useState("all");
  const now = new Date();

  const all = useMemo(
    () => toNotificationList(data?.data).map((n) => ({ ...n, route: routeForNotification(n.data) })),
    [data],
  );
  const unreadCount = all.filter((n) => !n.read).length;
  // Notifications are marked read as they come on screen. Ones that were
  // unread while the screen is open stay under "Unread" until it closes, so
  // the list doesn't shrink under the student's finger.
  const [keptUnread, setKeptUnread] = useState(() => new Set());
  useEffect(() => {
    const fresh = all.filter((n) => !n.read && !keptUnread.has(n.id));
    if (fresh.length) setKeptUnread((prev) => new Set([...prev, ...fresh.map((n) => n.id)]));
  }, [all, keptUnread]);
  const visible = filter === "unread" ? all.filter((n) => !n.read || keptUnread.has(n.id)) : all;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const groups = useMemo(() => groupByDay(visible, now), [visible]);
  const sections = useMemo(() => groups.map((g) => ({ title: g.title, data: g.items })), [groups]);

  // A row counts as seen once half of it has been on screen for a moment
  // (a fling straight past it doesn't count).
  const markReadRef = useRef(markRead);
  markReadRef.current = markRead;
  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 50, minimumViewTime: 250 }).current;
  const onViewableItemsChanged = useRef(({ viewableItems }) => {
    viewableItems.forEach(({ item, isViewable }) => {
      if (isViewable && item && !item.read) markReadRef.current(item.id);
    });
  }).current;

  // Announcements open in their sheet, over this list.
  const studentId = useSelector((state) => state.auth?.user?.id);
  const announcementsQuery = useStudentAnnouncements(studentId);
  const markSeen = useMarkAnnouncementSeen(studentId);
  const announcements = useMemo(() => toAnnouncements(announcementsQuery.data?.data), [announcementsQuery.data]);
  const openAnnouncement = useCallback(
    (announcement) => {
      if (!announcement.seen) markSeen.mutate(announcement.id);
      SheetManager.show("announcement-sheet", { payload: { ...announcement, seen: true, scheme: c.scheme } });
    },
    [markSeen, c.scheme],
  );
  // A tapped push about an announcement lands here with ?announcementId=.
  useOpenFromLink("announcementId", announcements, openAnnouncement);

  const openNotification = useCallback(
    (item) => {
      markRead(item.id);
      if (item.route === DEFAULT_ROUTE) return;
      const { pathname, params } = splitRoute(item.route);
      if (pathname === DEFAULT_ROUTE && params.announcementId) {
        const announcement = announcements.find((a) => a.id === params.announcementId);
        if (announcement) openAnnouncement(announcement);
        // Not (or no longer) among the student's announcements: the
        // notification's own text is all there is.
        return;
      }
      router.push(item.route);
    },
    [markRead, announcements, openAnnouncement, router],
  );

  let body;
  if (isLoading) body = <LoadingList />;
  else if (isError) body = <QueryError error={error} onRetry={refetch} />;
  else if (!visible.length)
    body =
      filter === "unread" && all.length ? (
        <EmptyState
          mascot="happy"
          title={t("You're all caught up")}
          message={t("No unread notifications. Older ones are under All.")}
        />
      ) : (
        <EmptyState
          mascot="happy"
          title={t("No notifications yet")}
          message={t("Results, exam timetables, fee updates and school news will show up here.")}
        />
      );
  else body = null;

  const refreshControl = (
    <RefreshControl
      refreshing={isRefetching && !isLoading}
      onRefresh={refetch}
      tintColor={c.primary}
      colors={[c.primary]}
      progressBackgroundColor={c.card}
    />
  );

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <View style={styles.top}>
        {/* As in Settings: the title is centred on the screen, with the back
            chevron at the left edge of the same row and "Mark all read" at
            the right, while anything is unread. */}
        <View style={styles.header}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace("/Home"))}
            accessibilityRole="button"
            accessibilityLabel={t("Go back")}
            hitSlop={12}
            style={styles.back}
          >
            <Back width={22} height={22} color={c.textPrimary} />
          </Pressable>
          <Text style={styles.heading} accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit>{t("Notifications")}</Text>
          {unreadCount ? (
            <Pressable
              onPress={() => markAll.mutate()}
              disabled={markAll.isPending}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t("Mark all {0} as read", [unreadCount])}
              style={({ pressed }) => [styles.markAll, pressed && { opacity: 0.6 }]}
            >
              <Text style={styles.markAllText}>{t("Mark all read")}</Text>
            </Pressable>
          ) : null}
        </View>

        {all.length ? (
          <SegmentedControl
            accessibilityLabel={t("Show notifications")}
            value={filter}
            onChange={setFilter}
            segments={[
              { id: "all", label: t("All"), count: all.length },
              { id: "unread", label: t("Unread"), count: unreadCount },
            ]}
          />
        ) : null}

      </View>

      {body ? (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.list} refreshControl={refreshControl}>
          {body}
        </ScrollView>
      ) : (
        <SectionList
          style={{ flex: 1 }}
          contentContainerStyle={styles.sections}
          sections={sections}
          keyExtractor={(item) => item.id}
          stickySectionHeadersEnabled={false}
          refreshControl={refreshControl}
          viewabilityConfig={viewabilityConfig}
          onViewableItemsChanged={onViewableItemsChanged}
          renderSectionHeader={({ section }) => (
            <Text style={styles.groupTitle} accessibilityRole="header">
              {section.title}
            </Text>
          )}
          renderSectionFooter={() => <View style={styles.groupGap} />}
          renderItem={({ item, index, section }) => (
            <NotificationRow
              item={item}
              now={now}
              index={index}
              last={index === section.data.length - 1}
              onOpen={openNotification}
            />
          )}
        />
      )}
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
    // Room is kept on both sides so the centred title never runs under
    // "Mark all read".
    heading: {
      fontFamily: "Poppins_700Bold",
      fontSize: 20,
      lineHeight: 28,
      color: c.textPrimary,
      textAlign: "center",
      paddingHorizontal: 100,
    },
    markAll: { position: "absolute", right: 0, zIndex: 1, paddingVertical: 6 },
    markAllText: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.scheme === "dark" ? c.primaryText : c.primary },
    list: { paddingTop: 16, paddingBottom: 40, gap: 20, flexGrow: 1 },
    sections: { paddingTop: 16, paddingBottom: 40 },
    groupGap: { height: 20 },
    groupTitle: {
      paddingHorizontal: 20,
      paddingBottom: 2,
      fontFamily: "Poppins_600SemiBold",
      fontSize: 13,
      color: c.scheme === "dark" ? c.textSecondary : c.textMuted,
    },
    row: { flexDirection: "row", gap: 14, paddingHorizontal: 20, paddingTop: 16 },
    rowPressed: { backgroundColor: c.pressed },
    icon: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
    content: { flex: 1, minWidth: 0, gap: 4, paddingBottom: 16 },
    divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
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
