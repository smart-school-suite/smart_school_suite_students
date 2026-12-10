import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import ActionSheet, { SheetManager } from "react-native-actions-sheet";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import { LogoutFilled } from "../../assets/icons/LogoutFilled";
import Avatar, { getAvatarSources, getInitials } from "../../components/ui/Avatar";
import { colorPrimitives } from "../../constants/theme";
import { useAuth } from "../../context/authContext";
import { getDisplayName } from "../../utils/student";

const c = colorPrimitives;

/**
 * Asks before signing out. Opened with SheetManager.show("logout-sheet").
 * Signing out clears the session, and the route guards then show the login
 * screen, so the sheet closes itself first.
 */
export default function LogoutSheet(props) {
  const insets = useSafeAreaInsets();
  const { handleLogout } = useAuth();
  const user = useSelector((state) => state.auth.user);
  const [pending, setPending] = useState(false);
  const name = getDisplayName(user);

  const close = () => SheetManager.hide(props.sheetId);

  const logout = async () => {
    if (pending) return;
    setPending(true);
    await close();
    await handleLogout();
  };

  return (
    <ActionSheet
      id={props.sheetId}
      gestureEnabled={!pending}
      closeOnTouchBackdrop={!pending}
      indicatorStyle={styles.handle}
      containerStyle={styles.container}
    >
      <View style={[styles.content, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <View style={styles.iconWrap}>
          <LogoutFilled width={28} height={28} color={c.danger[700]} />
        </View>

        <View style={{ gap: 6, alignItems: "center" }}>
          <Text style={styles.title} accessibilityRole="header">
            Log out?
          </Text>
          <Text style={styles.message}>
            You will need your email, password and a verification code to sign in again.
          </Text>
        </View>

        {user ? (
          <View style={styles.account}>
            <Avatar
              sources={getAvatarSources(user)}
              initials={getInitials(user?.first_name, user?.last_name, user?.name)}
              size={40}
              accessibilityLabel={name ? `${name}'s profile picture` : "Profile picture"}
            />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.accountLabel}>Signed in as</Text>
              <Text style={styles.accountName} numberOfLines={1}>
                {name || "Student"}
              </Text>
              {user?.email ? (
                <Text style={styles.accountEmail} numberOfLines={1}>
                  {user.email}
                </Text>
              ) : null}
            </View>
          </View>
        ) : null}

        <View style={styles.actions}>
          <Pressable
            onPress={logout}
            disabled={pending}
            accessibilityRole="button"
            accessibilityState={{ disabled: pending, busy: pending }}
            style={({ pressed }) => [styles.button, styles.danger, (pressed || pending) && { opacity: 0.85 }]}
          >
            {pending ? <ActivityIndicator color="#ffffff" /> : <Text style={styles.dangerText}>Log out</Text>}
          </Pressable>
          <Pressable
            onPress={close}
            disabled={pending}
            accessibilityRole="button"
            style={({ pressed }) => [styles.button, styles.cancel, pressed && { backgroundColor: c.light.colorSurface }]}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
        </View>
      </View>
    </ActionSheet>
  );
}

const styles = StyleSheet.create({
  container: { borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: "#ffffff" },
  handle: { width: 44, height: 5, backgroundColor: c.light.colorBorder, marginTop: 10 },
  content: { paddingHorizontal: 20, paddingTop: 20, gap: 20, alignItems: "stretch" },
  iconWrap: {
    alignSelf: "center",
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.danger[50],
  },
  title: { fontFamily: "Poppins_700Bold", fontSize: 21, lineHeight: 29, color: c.light.colorTextPrimary },
  message: {
    fontFamily: "Poppins_400Regular",
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    color: c.light.colorTextSecondary,
    maxWidth: 320,
  },
  account: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.light.colorBorder,
    backgroundColor: c.light.colorSurface,
  },
  accountLabel: { fontFamily: "Poppins_500Medium", fontSize: 11, color: c.light.colorTextMuted },
  accountName: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.light.colorTextPrimary },
  accountEmail: { fontFamily: "Poppins_400Regular", fontSize: 12, color: c.light.colorTextSecondary },
  actions: { gap: 10 },
  button: { height: 52, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  danger: { backgroundColor: c.danger[700] },
  dangerText: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: "#ffffff" },
  cancel: { borderWidth: 1, borderColor: c.light.colorBorder },
  cancelText: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.light.colorTextPrimary },
});
