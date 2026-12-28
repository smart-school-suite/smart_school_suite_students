import { Pressable, StyleSheet, Text, View } from "react-native";
import { softTone } from "../../theme/palette";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { timeAgo } from "../../utils/schedule";
import { authorInitials, labelStyle } from "./announcementStyles";
import Pill from "./Pill";
import { t } from "../../i18n/t";

/**
 * One announcement (from utils/homeData toAnnouncements). Tapping it calls `onPress` (Home opens the details sheet
 * and marks it read). Unread announcements carry a dot next to the time.
 */
export default function AnnouncementCard({ announcement, width, now, onPress }) {
  const p = useColors();
  const styles = useThemedStyles(makeStyles);
  const cat = labelStyle(announcement.label, announcement.labelColor);
  const tone = softTone(cat.color, cat.backgroundColor, p);
  const Icon = cat.Filled;
  const unread = !announcement.seen;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${unread ? t("Unread. ") : ""}${cat.label}: ${announcement.title}`}
      accessibilityHint={t("Opens the full announcement")}
      style={({ pressed }) => [
        styles.card,
        { width },
        unread && styles.cardUnread,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.topRow}>
        <Pill
          label={cat.label}
          color={tone.color}
          backgroundColor={tone.backgroundColor}
          icon={<Icon width={14} height={14} color={tone.color} />}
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
        <Text style={styles.more}>{t("Read more")}</Text>
      </View>
    </Pressable>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
  card: {
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 20,
    padding: 16,
    gap: 10,
    minHeight: 220,
  },
  cardUnread: { borderColor: c.primaryBorder },
  pressed: { opacity: 0.92, transform: [{ scale: 0.99 }] },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  timeWrap: { flexDirection: "row", alignItems: "center", gap: 6 },
  unreadDot: { width: 8, height: 8, borderRadius: 8, backgroundColor: c.primary },
  time: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.scheme === "dark" ? c.textSecondary : c.textMuted },
  timeUnread: { color: c.scheme === "dark" ? c.primaryText : c.primary, fontFamily: "Poppins_600SemiBold" },
  title: { fontFamily: "Poppins_600SemiBold", fontSize: 16, lineHeight: 23, color: c.textPrimary },
  titleUnread: { fontFamily: "Poppins_700Bold" },
  body: { fontFamily: "Poppins_400Regular", fontSize: 14, lineHeight: 21, color: c.textSecondary },
  footer: {
    marginTop: "auto",
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: c.border,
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
    backgroundColor: c.avatarBg,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontFamily: "Poppins_600SemiBold", fontSize: 10, color: c.avatarText },
  authorName: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.textSecondary, flexShrink: 1 },
  more: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.scheme === "dark" ? c.primaryText : c.primary },
  });
