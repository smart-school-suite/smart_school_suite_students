import { useRouter } from "expo-router";
import LogIn from "lucide-react-native/icons/log-in";
import School from "lucide-react-native/icons/school";
import UserLock from "lucide-react-native/icons/user-lock";
import { StyleSheet, Text, View } from "react-native";
import { AuthScreen, PrimaryButton, useAuthTextStyles } from "../../components/auth/AuthUi";
import { useAuth } from "../../context/authContext";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { t } from "../../i18n/t";

const NOT_ACTIVATED = {
  status: "not_activated",
  get title() {
    return t("Your account is not activated");
  },
  get description() {
    return t("Your student account has not been activated yet. Please contact your school administration to activate your account.");
  },
};

/**
 * Shown when the API refuses the student because their account activation
 * is missing or has ended: at sign-in, or while signed in (the app has then
 * signed them out). Points them to their school administration.
 */
function AccountInactiveScreen() {
  const router = useRouter();
  const c = useColors();
  const text = useAuthTextStyles();
  const styles = useThemedStyles(makeStyles);
  const { inactiveAccount, clearInactiveAccount } = useAuth();
  const info = inactiveAccount ?? NOT_ACTIVATED;
  const expired = info.status === "expired";

  const backToLogin = () => {
    // Cleared first, or Login would send the student straight back here.
    clearInactiveAccount();
    router.replace("/Login");
  };

  const steps = [
    {
      icon: School,
      title: t("Contact your school administration"),
      body: expired
        ? t("Ask your school's office to renew the activation of your student account.")
        : t("Ask your school's office to activate your student account."),
    },
    {
      icon: LogIn,
      title: t("Sign in again"),
      body: t("Once your account is activated, log in with your email and password."),
    },
  ];

  return (
    <AuthScreen>
      <View style={styles.page}>
        <View style={styles.body}>
          <View style={styles.badge}>
            <UserLock size={40} color={c.warnBar} strokeWidth={1.8} />
          </View>
          <View style={styles.intro}>
            <Text style={[text.title, styles.title, styles.center]} accessibilityRole="header">
              {info.title}
            </Text>
            <Text style={[text.body, styles.center]}>{info.description}</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t("What to do")}</Text>
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <View key={step.title} style={styles.step}>
                  <View style={styles.stepIcon}>
                    <Icon size={18} color={c.accentIcon} strokeWidth={2} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.stepTitle}>{step.title}</Text>
                    <Text style={styles.stepBody}>{step.body}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
        <PrimaryButton title={t("Back to login")} onPress={backToLogin} />
      </View>
    </AuthScreen>
  );
}
export default AccountInactiveScreen;

const makeStyles = (c) =>
  StyleSheet.create({
    page: { flex: 1, paddingHorizontal: 20, paddingTop: 24, paddingBottom: 24, gap: 24 },
    body: { flex: 1, justifyContent: "center", gap: 24 },
    badge: {
      alignSelf: "center",
      width: 88,
      height: 88,
      borderRadius: 44,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: c.warnSoft,
    },
    intro: { gap: 8 },
    title: { fontSize: 24, lineHeight: 32 },
    center: { textAlign: "center" },
    card: {
      backgroundColor: c.card,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: c.border,
      padding: 16,
      gap: 14,
    },
    cardTitle: {
      fontFamily: "Poppins_500Medium",
      fontSize: 12,
      letterSpacing: 0.8,
      textTransform: "uppercase",
      color: c.textSecondary,
    },
    step: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
    stepIcon: {
      width: 34,
      height: 34,
      borderRadius: 10,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: c.primarySoft,
    },
    stepTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 14, lineHeight: 20, color: c.textPrimary },
    stepBody: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 19, color: c.textSecondary },
  });
