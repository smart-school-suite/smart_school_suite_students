import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { BellLine } from "../../assets/icons/BellLine";
import { CheckFilled } from "../../assets/icons/CheckFilled";
import { SettingLine } from "../../assets/icons/SettingLine";
import { colorPrimitives } from "../../constants/theme";
import { useGetAllNotifications } from "../../hooks/api/notification/useGetAllNotification";
import {
  formatAmount,
  getAcademicLine,
  getCurrencyLabel,
  getDisplayName,
  getTuitionSummary,
} from "../../utils/student";
import Avatar, { getAvatarSources, getInitials } from "../ui/Avatar";

const c = colorPrimitives;

function IconButton({ onPress, label, children }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={({ pressed }) => [styles.iconBtn, pressed && { backgroundColor: c.primary[50] }]}
    >
      {children}
    </Pressable>
  );
}

/** What the student owes in tuition ("All paid" once nothing is left). */
function TuitionBalance({ user }) {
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
            <CheckFilled width={14} height={14} color="#1f7a1f" />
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

/** Signed-in student (from /me): avatar or initials, name, specialty · level, and tuition owed. */
export default function HomeHeader({ user }) {
  const router = useRouter();
  const { data: notifications } = useGetAllNotifications();
  const unread = Array.isArray(notifications?.data?.unread) ? notifications.data.unread.length : 0;
  const name = getDisplayName(user);
  const academic = getAcademicLine(user);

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
            <BellLine width={24} height={24} color={c.light.colorTextPrimary} />
            {unread ? (
              <View style={styles.badge} pointerEvents="none">
                <Text style={styles.badgeText}>{unread > 9 ? "9+" : unread}</Text>
              </View>
            ) : null}
          </IconButton>
          <IconButton label="Settings" onPress={() => router.push("/setting")}>
            <SettingLine width={24} height={24} color={c.light.colorTextPrimary} />
          </IconButton>
        </View>
      </View>

      <TuitionBalance user={user} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  identity: { flexDirection: "row", alignItems: "center", gap: 12, flexShrink: 1 },
  name: { fontFamily: "Poppins_700Bold", fontSize: 17, lineHeight: 24, color: c.light.colorTextPrimary },
  academic: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.light.colorTextSecondary },
  actions: { flexDirection: "row", alignItems: "center", gap: 4 },
  iconBtn: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  badge: {
    position: "absolute",
    top: 4,
    right: 3,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.light.colorPrimary,
  },
  badgeText: { fontFamily: "Poppins_700Bold", fontSize: 10, lineHeight: 12, color: "#ffffff" },
  // Not a card: just the amount owed.
  balance: { gap: 4 },
  balanceTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  balanceLabel: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.light.colorTextSecondary },
  amount: { fontFamily: "Poppins_700Bold", fontSize: 30, lineHeight: 40, color: c.light.colorTextPrimary },
  currency: { fontFamily: "Poppins_600SemiBold", fontSize: 16, color: c.light.colorTextSecondary },
  amountUnknown: { fontFamily: "Poppins_600SemiBold", fontSize: 18, color: c.light.colorTextMuted },
  paidPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 999,
    backgroundColor: c.success[100],
  },
  paidPillText: { fontFamily: "Poppins_600SemiBold", fontSize: 12, color: "#1f7a1f" },
});
