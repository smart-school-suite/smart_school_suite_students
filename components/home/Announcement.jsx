import { useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { useNow } from "../../hooks/useNow";
import { announcementLabelsResponse, studentAnnouncementsResponse } from "../../mocks/home";
import { toAnnouncements, toAnnouncementTabs } from "../../utils/homeData";
import FilterTab from "../ui/FilterTab";
import AnnouncementCard from "./AnnouncementCard";
import { categoryStyle } from "./announcementStyles";
import SectionHeader from "./SectionHeader";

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

/**
 * Announcements with category tabs ("All" selected by default). Tapping a
 * card opens a bottom sheet with all its details and marks it as read.
 */
// Until the API is wired in, the mocks stand in for its responses.
const MOCK_ITEMS = toAnnouncements(studentAnnouncementsResponse);
const MOCK_TABS = toAnnouncementTabs(announcementLabelsResponse);

function Announcement({ items = MOCK_ITEMS, tabs = MOCK_TABS }) {
  const styles = useThemedStyles(makeStyles);
  const { scheme } = useColors();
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
    SheetManager.show("announcement-sheet", { payload: { ...announcement, seen: true, scheme } });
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
  });
