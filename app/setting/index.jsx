import Constants from "expo-constants";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import { AdditionalFeeFilled } from "../../assets/icons/AdditionalFeeFilled";
import { Back } from "../../assets/icons/Back";
import { BellFilled } from "../../assets/icons/BellFilled";
import { CalendarFilled } from "../../assets/icons/CalendarFilled";
import { CacheFilled } from "../../assets/icons/CacheFilled";
import { ElectionFilled } from "../../assets/icons/ElectionFilled";
import { FormFilled } from "../../assets/icons/FormFilled";
import { Forward } from "../../assets/icons/Forward";
import { LogoutFilled } from "../../assets/icons/LogoutFilled";
import { MoonFilled } from "../../assets/icons/MoonFilled";
import { PasswordFilled } from "../../assets/icons/PasswordFilled";
import { StructureFilled } from "../../assets/icons/StructureFilled";
import { TransactionFilled } from "../../assets/icons/TransactionFilled";
import { TrashFilled } from "../../assets/icons/TrashFilled";
import { UserPlusFilled } from "../../assets/icons/UserPlusFilled";
import { VersionFilled } from "../../assets/icons/Version";
import AccountActivationCard from "../../components/settings/AccountActivationCard";
import Avatar, { getAvatarSources, getInitials } from "../../components/ui/Avatar";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { useStatusBarFor } from "../../theme/useStatusBarFor";
import { useThemePreference } from "../../hooks/useThemePreference";
import Languages from "lucide-react-native/icons/languages";
import { darkModeLabel } from "../../sheets/sheetContent/DarkModeSheet";
import { languageLabel } from "../../sheets/sheetContent/LanguageSheet";
import { useLanguage } from "../../i18n";
import { usernameHandle } from "../../utils/profileEdit";
import { getAcademicLine, getDisplayName } from "../../utils/student";
import { t } from "../../i18n/t";

// Lucide draws with size; the settings rows pass width and height.
const LanguageIcon = ({ width, color }) => <Languages size={width} color={color} strokeWidth={2.2} />;

const APP_VERSION = Constants.expoConfig?.version ?? null;

/**
 * Each row: an icon, a label, an optional hint, and what it does. A row with
 * `onPress` gets a chevron; `value` shows a read-only value instead; `soon`
 * marks a setting that is not available yet, so nothing pretends to work.
 */
function buildSections(router, themeChoice, language) {
  const go = (path) => () => router.push(path);
  return [
    {
      title: t("Academics"),
      rows: [
        { icon: CalendarFilled, label: t("Semesters"), hint: t("Dates, progress and courses"), onPress: go("/setting/academics/Semesters") },
      ],
    },
    {
      title: t("Finances"),
      rows: [
        { icon: StructureFilled, label: t("Tuition fee structure"), hint: t("How your tuition is broken down"), onPress: go("/setting/finances/TuitionFeeStructure") },
        { icon: AdditionalFeeFilled, label: t("Additional fees"), hint: t("Other charges on your account"), onPress: go("/setting/finances/AdditionalFee") },
        { icon: UserPlusFilled, label: t("Registration fees"), hint: t("Enrollment charges"), onPress: go("/setting/finances/RegistrationFee") },
        { icon: TransactionFilled, label: t("Transactions"), hint: t("Payments and refunds"), onPress: go("/setting/finances/Transaction") },
      ],
    },
    {
      title: t("Elections"),
      rows: [
        { icon: ElectionFilled, label: t("Election results"), hint: t("The latest outcomes"), onPress: go("/setting/election/ElectionResult") },
        { icon: FormFilled, label: t("My applications"), hint: t("Status of the posts you applied for"), onPress: go("/setting/election/Application") },
      ],
    },
    {
      title: t("Account"),
      rows: [
        { icon: PasswordFilled, label: t("Change password"), hint: t("Update the password you sign in with"), onPress: go("/setting/account/ChangePassword") },
        { icon: BellFilled, label: t("Notifications"), hint: t("Choose which alerts reach your phone"), onPress: go("/setting/account/Notifications") },
      ],
    },
    {
      title: t("App"),
      rows: [
        {
          icon: LanguageIcon,
          label: t("Language"),
          hint: t("English or French"),
          value: languageLabel(language),
          onPress: () => SheetManager.show("language-sheet"),
        },
        {
          icon: MoonFilled,
          label: t("Dark mode"),
          hint: t("On some screens for now"),
          value: darkModeLabel(themeChoice),
          onPress: () => SheetManager.show("dark-mode-sheet"),
        },
        {
          icon: CacheFilled,
          label: t("Clear cache"),
          hint: t("Load everything fresh from school"),
          onPress: () => SheetManager.show("clear-cache-sheet"),
        },
        { icon: VersionFilled, label: t("Version"), value: APP_VERSION ? `v${APP_VERSION}` : "—" },
      ],
    },
    {
      rows: [
        // A sheet rather than Alert.alert, which does nothing on web and cannot
        // show the account being signed out of.
        { icon: LogoutFilled, label: t("Log out"), danger: true, onPress: () => SheetManager.show("logout-sheet") },
        { icon: TrashFilled, label: t("Delete account"), danger: true, soon: true },
      ],
    },
  ];
}

function SettingRow({ row, last }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const Icon = row.icon;
  const content = (pressed) => (
    <View style={[styles.row, pressed && styles.rowPressed]}>
      <View style={[styles.iconTile, { backgroundColor: row.danger ? c.dangerSoft : c.primarySoft }]}>
        <Icon width={18} height={18} color={row.danger ? c.danger : c.accentIcon} />
      </View>
      <View style={[styles.rowBody, !last && styles.divider]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.label, row.danger && { color: c.danger }]} numberOfLines={1}>
            {row.label}
          </Text>
          {row.hint ? (
            <Text style={styles.hint} numberOfLines={1}>
              {row.hint}
            </Text>
          ) : null}
        </View>
        {row.value ? <Text style={styles.value}>{row.value}</Text> : null}
        {row.soon ? <Text style={styles.soon}>{t("Soon")}</Text> : null}
        {row.onPress && !row.danger ? (
          <Forward width={16} height={16} color={c.textSecondary} />
        ) : null}
      </View>
    </View>
  );

  if (!row.onPress) {
    return <View accessibilityLabel={row.soon ? t("{0}, coming soon", [row.label]) : undefined}>{content(false)}</View>;
  }
  return (
    <Pressable onPress={row.onPress} accessibilityRole="button" accessibilityLabel={row.label}>
      {({ pressed }) => content(pressed)}
    </Pressable>
  );
}

function Section({ title, rows }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={{ gap: 8 }}>
      {title ? <Text style={styles.sectionTitle}>{title}</Text> : null}
      <View style={styles.card}>
        {rows.map((row, i) => (
          <SettingRow key={row.label} row={row} last={i === rows.length - 1} />
        ))}
      </View>
    </View>
  );
}

/** Settings follows the student's dark mode choice. */
function SettingScreen() {
  return (
    <ThemeScope>
      <SettingContent />
    </ThemeScope>
  );
}

function SettingContent() {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  useStatusBarFor(c);
  const router = useRouter();
  const user = useSelector((state) => state.auth.user);
  const name = getDisplayName(user);
  const academic = getAcademicLine(user);
  const handle = usernameHandle(user?.username);
  const themeChoice = useThemePreference();
  const language = useLanguage();
  const sections = buildSections(router, themeChoice, language);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/Home");
  };

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable onPress={goBack} hitSlop={12} accessibilityRole="button" accessibilityLabel={t("Go back")} style={styles.back}>
            <Back width={22} height={22} color={c.textPrimary} />
          </Pressable>
          <Text style={styles.title} accessibilityRole="header">{t("Settings")}</Text>
        </View>

        <Pressable
          onPress={() => router.push("/profile/Profile")}
          accessibilityRole="button"
          accessibilityLabel={t("Open your profile")}
        >
          {({ pressed }) => (
            <View style={[styles.card, styles.profile, pressed && styles.rowPressed]}>
              <Avatar
                sources={getAvatarSources(user)}
                initials={getInitials(user?.first_name, user?.last_name, user?.name)}
                size={52}
                accessibilityLabel={name ? t("{0}'s profile picture", [name]) : t("Profile picture")}
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.name} numberOfLines={1}>
                  {name || t("Student")}
                </Text>
                {handle ? (
                  <Text style={styles.handle} numberOfLines={1}>
                    {handle}
                  </Text>
                ) : null}
                <Text style={styles.hint} numberOfLines={1}>
                  {academic || t("View your profile")}
                </Text>
              </View>
              <Forward width={16} height={16} color={c.textSecondary} />
            </View>
          )}
        </Pressable>

        <AccountActivationCard studentId={user?.id} />

        {sections.map((section, i) => (
          <Section key={section.title ?? `section-${i}`} title={section.title} rows={section.rows} />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
export default SettingScreen;

const makeStyles = (c) =>
  StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.page },
  content: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 40, gap: 20 },
  // The title is centred on the screen, not in the space left by the back
  // button, so the button sits on top of the row at the left edge.
  header: { minHeight: 44, justifyContent: "center" },
  back: { position: "absolute", left: 0, zIndex: 1, padding: 4, marginLeft: -4 },
  title: { fontFamily: "Poppins_700Bold", fontSize: 20, lineHeight: 28, color: c.textPrimary, textAlign: "center" },
  sectionTitle: {
    fontFamily: "Poppins_500Medium",
    fontSize: 12,
    letterSpacing: 0.8,
    textTransform: "uppercase",
    color: c.textSecondary,
    paddingHorizontal: 4,
  },
  card: {
    backgroundColor: c.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: c.border,
    overflow: "hidden",
  },
  profile: { flexDirection: "row", alignItems: "center", gap: 14, padding: 16 },
  name: { fontFamily: "Poppins_700Bold", fontSize: 17, lineHeight: 24, color: c.textPrimary },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingLeft: 16 },
  rowPressed: { backgroundColor: c.scheme === "dark" ? "#1f1f23" : c.pressed },
  iconTile: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  rowBody: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10, minHeight: 60, paddingVertical: 10, paddingRight: 16 },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
  label: { fontFamily: "Poppins_500Medium", fontSize: 14, lineHeight: 20, color: c.textPrimary },
  handle: { fontFamily: "Poppins_600SemiBold", fontSize: 13, lineHeight: 18, color: c.scheme === "dark" ? c.primaryText : c.primary },
  hint: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 18, color: c.textSecondary },
  value: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.textSecondary },
  soon: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 11,
    color: c.textSecondary,
    backgroundColor: c.soonBg,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    overflow: "hidden",
  },
  });
