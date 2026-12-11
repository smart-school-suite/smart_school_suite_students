import { useRouter } from "expo-router";
import { useMemo } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import { Back } from "../../assets/icons/Back";
import { CalendarFilled } from "../../assets/icons/CalendarFilled";
import { DepartmentFilled } from "../../assets/icons/DepartmentFilled";
import { EmailFilled } from "../../assets/icons/EmailFilled";
import { LevelFilled } from "../../assets/icons/LevelFilled";
import { ParentFilled } from "../../assets/icons/ParentFilled";
import { PhoneFilled } from "../../assets/icons/PhoneFilled";
import { SchoolFilled } from "../../assets/icons/SchoolFilled";
import { StepFilled } from "../../assets/icons/StepFilled";
import { UserDetailFilled } from "../../assets/icons/UserDetailFilled";
import { UserFilled } from "../../assets/icons/UserFilled";
import ProfilePhoto from "../../components/profile/ProfilePhoto";
import ProfileSkeleton from "../../components/skeleton/ProfileSkeleton";
import { QueryError } from "../../components/ui/QueryState";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { useStatusBarFor } from "../../theme/useStatusBarFor";
import { useGetProfileDetail } from "../../hooks/api/profile/useGetProfileDetails";
import { toProfileSections } from "../../utils/profileData";
import { getAcademicLine, getDisplayName } from "../../utils/student";

const ICONS = {
  school: SchoolFilled,
  department: DepartmentFilled,
  specialty: LevelFilled,
  level: StepFilled,
  username: UserFilled,
  first_name: UserDetailFilled,
  last_name: UserDetailFilled,
  dob: CalendarFilled,
  email: EmailFilled,
  phone: PhoneFilled,
  guardian_name: ParentFilled,
  guardian_phone: PhoneFilled,
};

function InfoRow({ row, last }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const Icon = ICONS[row.key] ?? UserDetailFilled;
  return (
    <View style={styles.row} accessible accessibilityLabel={`${row.label}: ${row.value ?? "not provided"}`}>
      <View style={styles.iconTile}>
        <Icon width={18} height={18} color={c.accentIcon} />
      </View>
      <View style={[styles.rowBody, !last && styles.divider]}>
        <Text style={styles.label}>{row.label}</Text>
        <Text style={[styles.value, !row.value && styles.missing]} numberOfLines={2}>
          {row.value ?? "Not provided"}
        </Text>
      </View>
    </View>
  );
}

function Section({ title, rows }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={{ gap: 8 }}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.card}>
        {rows.map((row, i) => (
          <InfoRow key={row.key} row={row} last={i === rows.length - 1} />
        ))}
      </View>
    </View>
  );
}

/** My account follows the student's dark mode choice. */
function ProfileScreen() {
  return (
    <ThemeScope>
      <ProfileContent />
    </ThemeScope>
  );
}

function ProfileContent() {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  useStatusBarFor(c);
  const router = useRouter();
  const authUser = useSelector((state) => state.auth.user);
  const { data, isLoading, isError, error, refetch, isRefetching } = useGetProfileDetail(authUser?.id);
  const profile = data?.data;
  const sections = useMemo(() => toProfileSections(profile), [profile]);

  // The header falls back to the signed-in user while the profile loads.
  const person = profile ?? authUser;
  const name = getDisplayName(person) || "Student";
  const academic = getAcademicLine(person);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/Home");
  };

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            tintColor={c.primary}
            colors={[c.primary]}
            progressBackgroundColor={c.card}
          />
        }
      >
        <View style={styles.header}>
          <Pressable onPress={goBack} hitSlop={12} accessibilityRole="button" accessibilityLabel="Go back" style={styles.back}>
            <Back width={22} height={22} color={c.textPrimary} />
          </Pressable>
          <Text style={styles.title} accessibilityRole="header">
            My account
          </Text>
        </View>

        <View style={styles.hero}>
          <ProfilePhoto size={112} />
          <Text style={styles.name} numberOfLines={1}>
            {name}
          </Text>
          {academic ? <Text style={styles.academic}>{academic}</Text> : null}
        </View>

        {isLoading ? (
          <ProfileSkeleton />
        ) : isError ? (
          <QueryError error={error} onRetry={refetch} />
        ) : (
          sections.map((section) => <Section key={section.title} title={section.title} rows={section.rows} />)
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
export default ProfileScreen;

const makeStyles = (c) =>
  StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.page },
  content: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 40, gap: 20 },
  // Same header as Settings: the title is centred on the screen and the back
  // button sits on top of the row at the left edge.
  header: { minHeight: 44, justifyContent: "center" },
  back: { position: "absolute", left: 0, zIndex: 1, padding: 4, marginLeft: -4 },
  title: { fontFamily: "Poppins_700Bold", fontSize: 20, lineHeight: 28, color: c.textPrimary, textAlign: "center" },
  hero: { alignItems: "center", gap: 4 },
  name: { fontFamily: "Poppins_700Bold", fontSize: 20, lineHeight: 28, color: c.textPrimary, marginTop: 8, textAlign: "center" },
  academic: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 20, color: c.textSecondary, textAlign: "center" },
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
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingLeft: 16 },
  iconTile: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.primarySoft,
  },
  rowBody: { flex: 1, justifyContent: "center", minHeight: 60, paddingVertical: 10, paddingRight: 16 },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
  label: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 18, color: c.textSecondary },
  value: { fontFamily: "Poppins_500Medium", fontSize: 14, lineHeight: 20, color: c.textPrimary },
  missing: { fontFamily: "Poppins_400Regular", fontStyle: "italic", color: c.textSecondary },
  });
