import { Pressable, StyleSheet, Text, View } from "react-native";
import { colorPrimitives } from "../../constants/theme";
import { timeAgo } from "../../utils/schedule";
import { authorInitials, labelStyle } from "./announcementStyles";
import Pill from "./Pill";

const c = colorPrimitives.light;

/**
 * One announcement (from utils/homeData toAnnouncements). Tapping it calls `onPress` (Home opens the details sheet
 * and marks it read). Unread announcements carry a dot next to the time.
 */
export default function AnnouncementCard({ announcement, width, now, onPress }) {
  const cat = labelStyle(announcement.label, announcement.labelColor);
  const Icon = cat.Filled;
  const unread = !announcement.seen;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${unread ? "Unread. " : ""}${cat.label}: ${announcement.title}`}
      accessibilityHint="Opens the full announcement"
      style={({ pressed }) => [
        styles.card,
        { width },
        unread && { borderColor: colorPrimitives.primary[200] },
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.topRow}>
        <Pill
          label={cat.label}
          color={cat.color}
          backgroundColor={cat.backgroundColor}
          icon={<Icon width={14} height={14} color={cat.color} />}
        />
        <View style={styles.timeWrap}>
          {unread ? <View style={styles.unreadDot} /> : null}
          <Text style={[styles.time, unread && styles.timeUnread]}>{timeAgo(announcement.published_at, now)}</Text>
        </View>
      </View>

      <Text style={[styles.title, unread && styles.titleUnread]} numberOfLines={2}>
        {announcement.title}
      </Text>
      <Text style={styles.body} numberOfLines={3}>
        {announcement.content}
      </Text>

      <View style={styles.footer}>
        {/* Who it comes from: the announcement's category (e.g. Registry). */}
        {announcement.category ? (
          <View style={styles.author}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{authorInitials(announcement.category)}</Text>
            </View>
            <Text style={styles.authorName} numberOfLines={1}>
              {announcement.category}
            </Text>
          </View>
        ) : (
          <View />
        )}
        <Text style={styles.more}>Read more</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: c.colorBorder,
    borderRadius: 20,
    padding: 16,
    gap: 10,
    minHeight: 220,
  },
  pressed: { opacity: 0.92, transform: [{ scale: 0.99 }] },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  timeWrap: { flexDirection: "row", alignItems: "center", gap: 6 },
  unreadDot: { width: 8, height: 8, borderRadius: 8, backgroundColor: c.colorPrimary },
  time: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.colorTextMuted },
  timeUnread: { color: c.colorPrimary, fontFamily: "Poppins_600SemiBold" },
  title: { fontFamily: "Poppins_600SemiBold", fontSize: 16, lineHeight: 23, color: c.colorTextPrimary },
  titleUnread: { fontFamily: "Poppins_700Bold" },
  body: { fontFamily: "Poppins_400Regular", fontSize: 14, lineHeight: 21, color: c.colorTextSecondary },
  footer: {
    marginTop: "auto",
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: c.colorBorder,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  author: { flexDirection: "row", alignItems: "center", gap: 8, flexShrink: 1 },
  avatar: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colorPrimitives.primary[100],
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontFamily: "Poppins_600SemiBold", fontSize: 10, color: colorPrimitives.primary[700] },
  authorName: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.colorTextSecondary, flexShrink: 1 },
  more: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.colorPrimary },
});
