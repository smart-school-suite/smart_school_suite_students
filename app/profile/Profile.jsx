import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useRef } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import { Back } from "../../assets/icons/Back";
import { CalendarFilled } from "../../assets/icons/CalendarFilled";
import { DepartmentFilled } from "../../assets/icons/DepartmentFilled";
import { EmailFilled } from "../../assets/icons/EmailFilled";
import { Forward } from "../../assets/icons/Forward";
import { LevelFilled } from "../../assets/icons/LevelFilled";
import { ParentFilled } from "../../assets/icons/ParentFilled";
import { PhoneFilled } from "../../assets/icons/PhoneFilled";
import { SchoolFilled } from "../../assets/icons/SchoolFilled";
import { StepFilled } from "../../assets/icons/StepFilled";
import { UserDetailFilled } from "../../assets/icons/UserDetailFilled";
import { UserFilled } from "../../assets/icons/UserFilled";
import { Notice } from "../../components/election/ElectionUi";
import ProfilePhoto from "../../components/profile/ProfilePhoto";
import ProfileSkeleton from "../../components/skeleton/ProfileSkeleton";
import { QueryError } from "../../components/ui/QueryState";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { useStatusBarFor } from "../../theme/useStatusBarFor";
import { useGetProfileDetail } from "../../hooks/api/profile/useGetProfileDetails";
import { toProfileSections } from "../../utils/profileData";
import { EDITABLE_FIELDS, usernameHandle } from "../../utils/profileEdit";
import { getAcademicLine, getDisplayName } from "../../utils/student";
import { t as tr } from "../../i18n/t";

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

/** Rows the student can change themselves open Edit profile at that field. */
const EDITABLE = new Set(EDITABLE_FIELDS.map((f) => f.key));

function InfoRow({ row, last, onEdit }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const Icon = ICONS[row.key] ?? UserDetailFilled;
  const content = (pressed) => (
    <View style={[styles.row, pressed && styles.rowPressed]}>
      <View style={styles.iconTile}>
        <Icon width={18} height={18} color={c.accentIcon} />
      </View>
      <View style={[styles.rowBody, onEdit && styles.rowBodyEditable, !last && styles.divider]}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.label}>{row.label}</Text>
          <Text style={[styles.value, !row.value && styles.missing]} numberOfLines={2}>
            {row.value ?? (onEdit ? tr("Add yours") : tr("Not provided"))}
          </Text>
        </View>
        {onEdit ? (
          <>
            <Text style={styles.editHint}>{tr("Edit")}</Text>
            <Forward width={16} height={16} color={c.textSecondary} />
          </>
        ) : null}
      </View>
    </View>
  );
  if (!onEdit) {
    return (
      <View accessible accessibilityLabel={`${row.label}: ${row.value ?? tr("not provided")}`}>
        {content(false)}
      </View>
    );
  }
  return (
    <Pressable
      onPress={onEdit}
      accessibilityRole="button"
      accessibilityLabel={`${row.label}: ${row.value ?? tr("not provided")}`}
      accessibilityHint={tr("Change your {0}", [row.label.toLowerCase()])}
    >
      {({ pressed }) => content(pressed)}
    </Pressable>
  );
}

function Section({ title, rows, onEdit }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={{ gap: 8 }}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.card}>
        {rows.map((row, i) => (
          <InfoRow
            key={row.key}
            row={row}
            last={i === rows.length - 1}
            onEdit={EDITABLE.has(row.key) ? () => onEdit(row.key) : null}
          />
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
  const { updated } = useLocalSearchParams();
  const scrollRef = useRef(null);
  const authUser = useSelector((state) => state.auth.user);
  const { data, isLoading, isError, error, refetch, isRefetching } = useGetProfileDetail(authUser?.id);
  const profile = data?.data;
  const sections = useMemo(() => toProfileSections(profile), [profile]);

  // The header falls back to the signed-in user while the profile loads.
  const person = profile ?? authUser;
  const name = getDisplayName(person) || tr("Student");
  const academic = getAcademicLine(person);
  const handle = usernameHandle(person?.username);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/Home");
  };

  const edit = (field) => router.push(field ? { pathname: "/profile/EditProfile", params: { field } } : "/profile/EditProfile");

  // Back from Edit profile after saving: say so for a few seconds.
  useEffect(() => {
    if (!updated) return undefined;
    scrollRef.current?.scrollTo({ y: 0, animated: true });
    const t = setTimeout(() => router.setParams({ updated: undefined }), 4000);
    return () => clearTimeout(t);
  }, [updated, router]);

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView
        ref={scrollRef}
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
          <Pressable onPress={goBack} hitSlop={12} accessibilityRole="button" accessibilityLabel={tr("Go back")} style={styles.back}>
            <Back width={22} height={22} color={c.textPrimary} />
          </Pressable>
          <Text style={styles.title} accessibilityRole="header">{tr("My account")}</Text>
          <Pressable
            onPress={() => edit()}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={tr("Edit profile")}
            style={styles.editButton}
          >
            <Text style={styles.editButtonText}>{tr("Edit")}</Text>
          </Pressable>
        </View>

        {updated ? (
          <Notice tone="success" title={tr("Profile updated")}>{tr("Your changes are saved.")}</Notice>
        ) : null}

        <View style={styles.hero}>
          <ProfilePhoto size={112} />
          <Text style={styles.name} numberOfLines={1}>
            {name}
          </Text>
          {handle ? (
            <Text style={styles.handle} numberOfLines={1}>
              {handle}
            </Text>
          ) : null}
          {academic ? <Text style={styles.academic}>{academic}</Text> : null}
        </View>

        {isLoading ? (
          <ProfileSkeleton />
        ) : isError ? (
          <QueryError error={error} onRetry={refetch} />
        ) : (
          sections.map((section) => (
            <Section key={section.title} title={section.title} rows={section.rows} onEdit={edit} />
          ))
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
  handle: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 14,
    lineHeight: 20,
    color: c.scheme === "dark" ? c.primaryText : c.primary,
    textAlign: "center",
  },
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
  rowBodyEditable: { flexDirection: "row", alignItems: "center", justifyContent: "flex-start", gap: 6 },
  rowPressed: { backgroundColor: c.scheme === "dark" ? "#1f1f23" : c.pressed },
  editHint: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.scheme === "dark" ? c.primaryText : c.primary },
  editButton: { position: "absolute", right: 0, zIndex: 1, paddingVertical: 6, paddingHorizontal: 4 },
  editButtonText: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.scheme === "dark" ? c.primaryText : c.primary },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
  label: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 18, color: c.textSecondary },
  value: { fontFamily: "Poppins_500Medium", fontSize: 14, lineHeight: 20, color: c.textPrimary },
  missing: { fontFamily: "Poppins_400Regular", fontStyle: "italic", color: c.textSecondary },
  });
