import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { BellLine } from "../../assets/icons/BellLine";
import { CheckFilled } from "../../assets/icons/CheckFilled";
import { SettingLine } from "../../assets/icons/SettingLine";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { useGetAllNotifications } from "../../hooks/api/notification/useGetAllNotification";
import { useNow } from "../../hooks/useNow";
import { greeting } from "../../utils/profileEdit";
import {
  formatAmount,
  getAcademicLine,
  getCurrencyLabel,
  getDisplayName,
  getTuitionSummary,
} from "../../utils/student";
import Avatar, { getAvatarSources, getInitials } from "../ui/Avatar";

function IconButton({ onPress, label, children }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={({ pressed }) => [styles.iconBtn, pressed && styles.iconBtnPressed]}
    >
      {children}
    </Pressable>
  );
}

/** What the student owes in tuition ("All paid" once nothing is left). */
function TuitionBalance({ user }) {
  const styles = useThemedStyles(makeStyles);
  const colors = useColors();
  const router = useRouter();
  const summary = getTuitionSummary(user);
  const currency = getCurrencyLabel(user);
  const settled = summary && summary.total > 0 && summary.owed <= 0;

  return (
    <Pressable
      onPress={() => router.push("/setting/finances/Transaction")}
      accessibilityRole="button"
      accessibilityHint="Opens your tuition payments"
      style={({ pressed }) => [styles.balance, pressed && { opacity: 0.7 }]}
    >
      <View style={styles.balanceTop}>
        <Text style={styles.balanceLabel}>Tuition fee owed</Text>
        {settled ? (
          <View style={styles.paidPill}>
            <CheckFilled width={14} height={14} color={colors.okText} />
            <Text style={styles.paidPillText}>All paid</Text>
          </View>
        ) : null}
      </View>

      {summary ? (
        <Text style={styles.amount} accessibilityLabel={`${formatAmount(summary.owed)} ${currency} owed`}>
          {formatAmount(summary.owed)} <Text style={styles.currency}>{currency}</Text>
        </Text>
      ) : (
        <Text style={styles.amountUnknown}>Balance unavailable</Text>
      )}
    </Pressable>
  );
}

/**
 * Signed-in student (from /me): avatar or initials, a greeting with their
 * username, name, specialty · level, and tuition owed.
 */
export default function HomeHeader({ user }) {
  const styles = useThemedStyles(makeStyles);
  const colors = useColors();
  const router = useRouter();
  const { data: notifications } = useGetAllNotifications();
  const unread = Array.isArray(notifications?.data?.unread) ? notifications.data.unread.length : 0;
  const name = getDisplayName(user);
  const academic = getAcademicLine(user);
  // "Good morning, @jane.doe 🌻": follows the clock, a minute at a time.
  const now = useNow(60000);
  const hello = greeting(now, user?.username);

  return (
    <View style={{ gap: 16 }}>
      <View style={styles.row}>
        <Pressable
          onPress={() => router.push("/profile/Profile")}
          accessibilityRole="button"
          accessibilityLabel="Open your profile"
          style={styles.identity}
        >
          <Avatar
            sources={getAvatarSources(user)}
            initials={getInitials(user?.first_name, user?.last_name, user?.name)}
            size={48}
            accessibilityLabel={name ? `${name}'s profile picture` : "Profile picture"}
          />
          <View style={{ flexShrink: 1 }}>
            <Text style={styles.greeting} numberOfLines={1}>
              {hello}
            </Text>
            <Text style={styles.name} numberOfLines={1}>
              {name || "Student"}
            </Text>
            {academic ? (
              <Text style={styles.academic} numberOfLines={2}>
                {academic}
              </Text>
            ) : null}
          </View>
        </Pressable>

        <View style={styles.actions}>
          <IconButton
            label={unread ? `Notifications, ${unread} unread` : "Notifications"}
            onPress={() => router.push("/notification/Notification")}
          >
            <BellLine width={24} height={24} color={colors.textPrimary} />
            {unread ? (
              <View style={styles.badge} pointerEvents="none">
                <Text style={styles.badgeText}>{unread > 9 ? "9+" : unread}</Text>
              </View>
            ) : null}
          </IconButton>
          <IconButton label="Settings" onPress={() => router.push("/setting")}>
            <SettingLine width={24} height={24} color={colors.textPrimary} />
          </IconButton>
        </View>
      </View>

      <TuitionBalance user={user} />
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  identity: { flexDirection: "row", alignItems: "center", gap: 12, flexShrink: 1 },
  name: { fontFamily: "Poppins_700Bold", fontSize: 17, lineHeight: 24, color: c.textPrimary },
  academic: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.textSecondary },
  greeting: { fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 18, color: c.scheme === "dark" ? c.primaryText : c.primary },
  actions: { flexDirection: "row", alignItems: "center", gap: 4 },
  iconBtnPressed: { backgroundColor: c.pressed },
  iconBtn: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  // The unread count on the bell: a pill that grows with "9+", ringed in the
  // page colour so it stands off the icon.
  badge: {
    position: "absolute",
    top: 1,
    right: 0,
    minWidth: 22,
    height: 22,
    paddingHorizontal: 5,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: c.page,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.primary,
  },
  // Poppins' line box is about 1.4x its size: a line height of 15 for 11pt
  // text fits it, so the digits sit in the middle on both platforms. Android
  // would otherwise add font padding above and push them down.
  badgeText: {
    fontFamily: "Poppins_700Bold",
    fontSize: 11,
    lineHeight: 15,
    color: "#ffffff",
    textAlign: "center",
    textAlignVertical: "center",
    includeFontPadding: false,
    fontVariant: ["tabular-nums"],
  },
  // Not a card: just the amount owed.
  balance: { gap: 4 },
  balanceTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  balanceLabel: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.textSecondary },
  amount: { fontFamily: "Poppins_700Bold", fontSize: 30, lineHeight: 40, color: c.textPrimary },
  currency: { fontFamily: "Poppins_600SemiBold", fontSize: 16, color: c.textSecondary },
  amountUnknown: { fontFamily: "Poppins_600SemiBold", fontSize: 18, color: c.textMuted },
  paidPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 999,
    backgroundColor: c.okBg,
  },
  paidPillText: { fontFamily: "Poppins_600SemiBold", fontSize: 12, color: c.okText },
  });
