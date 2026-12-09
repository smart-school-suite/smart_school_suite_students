import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { BellLine } from "../../assets/icons/BellLine";
import { CheckFilled } from "../../assets/icons/CheckFilled";
import { SettingLine } from "../../assets/icons/SettingLine";
import { colorPrimitives } from "../../constants/theme";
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

/** What the student owes, with how much of the year's tuition is already paid. */
function TuitionBalance({ user }) {
  const router = useRouter();
  const summary = getTuitionSummary(user);
  const currency = getCurrencyLabel(user);
  const paidRatio = summary?.total > 0 ? Math.min(1, summary.paid / summary.total) : 0;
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

      {summary && summary.total > 0 ? (
        <View style={{ gap: 6 }}>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${Math.round(paidRatio * 100)}%` }]} />
          </View>
          <View style={styles.metaRow}>
            <Text style={styles.balanceMeta}>
              {formatAmount(summary.paid)} of {formatAmount(summary.total)} {currency} paid
            </Text>
            <Text style={styles.percent}>{Math.round(paidRatio * 100)}%</Text>
          </View>
        </View>
      ) : summary ? (
        <Text style={styles.balanceMeta}>No tuition fee recorded yet</Text>
      ) : null}
    </Pressable>
  );
}

/** Signed-in student (from /me): avatar or initials, name, specialty · level, and tuition owed. */
export default function HomeHeader({ user }) {
  const router = useRouter();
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
          <IconButton label="Notifications" onPress={() => router.push("/notification/Notification")}>
            <BellLine width={24} height={24} color={c.light.colorTextPrimary} />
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
  iconBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  // Not a card: just the amount owed and the payment progress.
  balance: { gap: 8 },
  balanceTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  balanceLabel: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.light.colorTextSecondary },
  amount: { fontFamily: "Poppins_700Bold", fontSize: 30, lineHeight: 40, color: c.light.colorTextPrimary },
  currency: { fontFamily: "Poppins_600SemiBold", fontSize: 16, color: c.light.colorTextSecondary },
  amountUnknown: { fontFamily: "Poppins_600SemiBold", fontSize: 18, color: c.light.colorTextMuted },
  track: { height: 8, borderRadius: 8, backgroundColor: c.primary[100], overflow: "hidden" },
  fill: { height: "100%", borderRadius: 8, backgroundColor: c.light.colorPrimary },
  metaRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  percent: { fontFamily: "Poppins_600SemiBold", fontSize: 12, color: c.light.colorTextSecondary },
  balanceMeta: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.light.colorTextMuted },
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
