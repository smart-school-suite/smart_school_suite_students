import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import { colorPrimitives } from "../../constants/theme";
import { useNow } from "../../hooks/useNow";
import { announcementLabelsResponse, studentAnnouncementsResponse } from "../../mocks/home";
import { toAnnouncements, toAnnouncementTabs } from "../../utils/homeData";
import AnnouncementCard from "./AnnouncementCard";
import { categoryStyle } from "./announcementStyles";
import SectionHeader from "./SectionHeader";

const c = colorPrimitives;

/** Category tab: primary + white when selected, ghost otherwise. */
function CategoryTab({ id, label, count, selected, onPress }) {
  const { Line, Filled } = categoryStyle(id);
  const Icon = selected ? Filled : Line;
  const fg = selected ? "#ffffff" : c.light.colorTextSecondary;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      accessibilityLabel={`${label}, ${count}`}
      style={({ pressed }) => [
        styles.tab,
        selected ? styles.tabSelected : styles.tabGhost,
        pressed && !selected && styles.tabGhostPressed,
      ]}
    >
      <Icon width={16} height={16} color={fg} />
      <Text style={[styles.tabText, { color: fg }]}>{label}</Text>
      <View style={[styles.count, selected ? styles.countSelected : styles.countGhost]}>
        <Text style={[styles.countText, { color: selected ? "#ffffff" : c.light.colorTextSecondary }]}>{count}</Text>
      </View>
    </Pressable>
  );
}

/**
 * Announcements with category tabs ("All" selected by default). Tapping a
 * card opens a bottom sheet with all its details and marks it as read.
 */
// Until the API is wired in, the mocks stand in for its responses.
const MOCK_ITEMS = toAnnouncements(studentAnnouncementsResponse);
const MOCK_TABS = toAnnouncementTabs(announcementLabelsResponse);

function Announcement({ items = MOCK_ITEMS, tabs = MOCK_TABS }) {
  const now = useNow(60000);
  const { width: screenWidth } = useWindowDimensions();
  const cardWidth = Math.min(Math.round(screenWidth * 0.82), 360);
  const [category, setCategory] = useState("all");
  const [readIds, setReadIds] = useState(() => new Set());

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
    SheetManager.show("announcement-sheet", { payload: { ...announcement, seen: true } });
  };

  return (
    <View style={styles.section}>
      <SectionHeader
        title="Announcements"
        caption={unread ? `${unread} unread` : "You're all caught up"}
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
          <Text style={styles.emptyTitle}>Nothing here yet</Text>
          <Text style={styles.emptyText}>
            There are no {categoryStyle(category).label.toLowerCase()} announcements right now.
          </Text>
        </View>
      )}
    </View>
  );
}
export default Announcement;

const styles = StyleSheet.create({
  section: { gap: 12 },
  tabs: { columnGap: 8, paddingRight: 20 },
  tab: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 40,
    paddingLeft: 14,
    paddingRight: 8,
    borderRadius: 999,
  },
  tabSelected: { backgroundColor: c.light.colorPrimary, borderWidth: 1, borderColor: c.light.colorPrimary },
  tabGhost: { backgroundColor: "transparent", borderWidth: 1, borderColor: c.light.colorBorder },
  tabGhostPressed: { backgroundColor: c.primary[50] },
  tabText: { fontFamily: "Poppins_600SemiBold", fontSize: 14 },
  count: { minWidth: 22, height: 22, paddingHorizontal: 6, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  countSelected: { backgroundColor: "rgba(255,255,255,0.25)" },
  countGhost: { backgroundColor: "#e8eef2" },
  countText: { fontFamily: "Poppins_600SemiBold", fontSize: 11 },
  empty: {
    alignItems: "center",
    gap: 4,
    paddingVertical: 28,
    paddingHorizontal: 24,
    borderRadius: 20,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: c.light.colorBorder,
    backgroundColor: "#ffffff",
  },
  emptyTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.light.colorTextPrimary },
  emptyText: { fontFamily: "Poppins_400Regular", fontSize: 13, textAlign: "center", color: c.light.colorTextMuted },
});
