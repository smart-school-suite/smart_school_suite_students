import { Skeleton } from "moti/skeleton";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { useNow } from "../../hooks/useNow";
import { toAnnouncements, toAnnouncementTabs } from "../../utils/homeData";
import { describeApiError } from "../../utils/safe";
import FilterTab from "../ui/FilterTab";
import AnnouncementCard from "./AnnouncementCard";
import { categoryStyle } from "./announcementStyles";
import SectionHeader from "./SectionHeader";
import { t } from "../../i18n/t";

/** Category tab with the category's icon (filled when selected). */
function CategoryTab({ id, label, count, selected, onPress }) {
  const { Line, Filled } = categoryStyle(id);
  const Icon = selected ? Filled : Line;
  return (
    <FilterTab
      label={label}
      count={count}
      selected={selected}
      onPress={onPress}
      renderIcon={(color) => <Icon width={16} height={16} color={color} />}
    />
  );
}

/** A compact message in place of the cards: nothing to show, or a failure with a retry. */
function Notice({ title, message, onRetry }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyTitle}>{title}</Text>
      {message ? <Text style={styles.emptyText}>{message}</Text> : null}
      {onRetry ? (
        <Pressable onPress={onRetry} accessibilityRole="button" style={({ pressed }) => [styles.retry, pressed && { opacity: 0.85 }]}>
          <Text style={styles.retryText}>{t("Try again")}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function Loading({ width }) {
  const mode = useColors().scheme;
  return (
    <View style={{ gap: 12 }} accessibilityLabel={t("Loading announcements")}>
      <View style={{ flexDirection: "row", gap: 8 }}>
        {[90, 100, 110].map((w) => (
          <Skeleton key={w} colorMode={mode} width={w} height={36} radius={18} />
        ))}
      </View>
      <View style={{ flexDirection: "row", gap: 12 }}>
        <Skeleton colorMode={mode} width={width} height={220} radius={20} />
        <Skeleton colorMode={mode} width={60} height={220} radius={20} />
      </View>
    </View>
  );
}

/**
 * Announcements with category tabs ("All" selected by default). Tapping a
 * card opens a bottom sheet with all its details and marks it as read.
 *
 * `query` is useStudentAnnouncements' result (GET announcement/student/announcements),
 * `labelsQuery` useGetAnnouncementLabels' (GET announcement-label), for the
 * tabs' order and colours. `onSeen(id)` tells the API an announcement was read.
 */
function Announcement({ query, labelsQuery, onSeen }) {
  const styles = useThemedStyles(makeStyles);
  const { scheme } = useColors();
  const now = useNow(60000);
  const { width: screenWidth } = useWindowDimensions();
  const cardWidth = Math.min(Math.round(screenWidth * 0.82), 360);
  const [category, setCategory] = useState("all");
  const [readIds, setReadIds] = useState(() => new Set());
  const rows = query?.data?.data;
  const items = useMemo(() => toAnnouncements(rows), [rows]);
  const labels = labelsQuery?.data?.data;
  const tabs = useMemo(() => toAnnouncementTabs(labels, items), [labels, items]);

  const list = useMemo(
    () =>
      items
        .map((a) => ({ ...a, seen: a.seen || readIds.has(a.id) }))
        .sort((a, b) => new Date(b.published_at) - new Date(a.published_at)),
    [items, readIds],
  );
  const counts = useMemo(() => {
    const out = { all: list.length };
    list.forEach((a) => (out[a.label] = (out[a.label] ?? 0) + 1));
    return out;
  }, [list]);
  const visible = category === "all" ? list : list.filter((a) => a.label === category);
  const unread = list.filter((a) => !a.seen).length;

  // A new tab starts from its first card.
  const listRef = useRef(null);
  useEffect(() => {
    listRef.current?.scrollTo({ x: 0, animated: false });
  }, [category]);

  // Opening an announcement shows all its details and marks it read.
  const open = (announcement) => {
    setReadIds((prev) => (prev.has(announcement.id) ? prev : new Set(prev).add(announcement.id)));
    if (!announcement.seen) onSeen?.(announcement.id);
    SheetManager.show("announcement-sheet", { payload: { ...announcement, seen: true, scheme } });
  };

  // A failed refresh keeps the announcements already shown.
  if (query?.isLoading || !list.length) {
    let body;
    if (query?.isLoading) body = <Loading width={cardWidth} />;
    else if (query?.isError) {
      const { title, message } = describeApiError(query.error);
      body = <Notice title={title} message={message} onRetry={() => query.refetch()} />;
    } else {
      body = <Notice title={t("No announcements")} message={t("Announcements from your school will show here.")} />;
    }
    return (
      <View style={styles.section}>
        <SectionHeader title={t("Announcements")} />
        {body}
      </View>
    );
  }

  return (
    <View style={styles.section}>
      <SectionHeader
        title={t("Announcements")}
        caption={unread ? t("{0} unread", [unread]) : t("You're all caught up")}
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabs}
        accessibilityRole="tablist"
      >
        {tabs.map((cat) => (
          <CategoryTab
            key={cat.id}
            id={cat.id}
            label={categoryStyle(cat.id).label}
            count={counts[cat.id] ?? 0}
            selected={category === cat.id}
            onPress={() => {
              setCategory(cat.id);
            }}
          />
        ))}
      </ScrollView>

      {visible.length ? (
        <ScrollView
          ref={listRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={cardWidth + 12}
          decelerationRate="fast"
          contentContainerStyle={{ columnGap: 12, paddingRight: 20, alignItems: "flex-start" }}
        >
          {visible.map((a) => (
            <AnnouncementCard
              key={a.id}
              announcement={a}
              width={cardWidth}
              now={now}
              onPress={() => open(a)}
            />
          ))}
        </ScrollView>
      ) : (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>{t("Nothing here yet")}</Text>
          <Text style={styles.emptyText}>{t("There are no {0} announcements right now.", [categoryStyle(category).label.toLowerCase()])}</Text>
        </View>
      )}
    </View>
  );
}
export default Announcement;

const makeStyles = (c) =>
  StyleSheet.create({
  section: { gap: 12 },
  tabs: { columnGap: 8, paddingRight: 20 },
  empty: {
    alignItems: "center",
    gap: 4,
    paddingVertical: 28,
    paddingHorizontal: 24,
    borderRadius: 20,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: c.border,
    backgroundColor: c.card,
  },
  emptyTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.textPrimary },
  emptyText: { fontFamily: "Poppins_400Regular", fontSize: 13, textAlign: "center", color: c.scheme === "dark" ? c.textSecondary : c.textMuted },
  retry: { marginTop: 8, paddingHorizontal: 18, paddingVertical: 8, borderRadius: 999, backgroundColor: c.primary },
  retryText: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: "#ffffff" },
  });
