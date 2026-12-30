import { useRouter } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import ActionSheet, { ScrollView, SheetManager } from "react-native-actions-sheet";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSheetScrollStyle } from "../../hooks/useSheetScrollStyle";
import { DepartmentLine } from "../../assets/icons/DepartmentLine";
import { Level } from "../../assets/icons/Level";
import { CalendarLine } from "../../assets/icons/CalendarLine";
import { SchoolLine } from "../../assets/icons/SchoolLine";
import { Star } from "../../assets/icons/Star";
import { CourseCodeRow, CourseTypePills, JointCourseCard, lecturerInitials } from "../../components/course/courseParts";
import Avatar from "../../components/ui/Avatar";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import RichContent from "../../components/ui/RichContent";
import { t, tn } from "../../i18n/t";

function SectionTitle({ children }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Text style={styles.sectionTitle} accessibilityRole="header">
      {children}
    </Text>
  );
}

function DetailRow({ icon, label, value }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.detailRow}>
      <View style={styles.detailIcon}>{icon}</View>
      <View style={{ flexShrink: 1 }}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue}>{value}</Text>
      </View>
    </View>
  );
}

/**
 * Everything about one course. Opened with SheetManager.show("course-sheet",
 * { payload: course }). Follows the dark mode choice, like the Courses tab.
 */
export default function CourseSheet(props) {
  return (
    <ThemeScope>
      <CourseSheetBody {...props} />
    </ThemeScope>
  );
}

function CourseSheetBody(props) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const scrollStyle = useSheetScrollStyle();
  const course = props?.payload ?? {};
  const lecturers = Array.isArray(course.lecturers) ? course.lecturers : [];
  const credit = Number(course.credit) || 0;
  const meta = [course.semester, tn(credit, "{0} credit", "{0} credits")].filter(Boolean).join(" · ");
  const iconColor = c.primaryText;
  const sharedWith = Array.isArray(course.sharedWith) ? course.sharedWith : [];

  const close = () => SheetManager.hide(props.sheetId);
  const openMaterials = async () => {
    await close();
    router.push({ pathname: "/course-materials/[courseId]", params: { courseId: course.id, title: course.title } });
  };

  return (
    <ActionSheet id={props.sheetId} gestureEnabled indicatorStyle={styles.handle} containerStyle={styles.container}>
      <ScrollView style={scrollStyle} contentContainerStyle={{ paddingBottom: 8 }}>
        <View style={styles.content}>
          <View style={styles.topRow}>
            <CourseCodeRow code={course.code} joint={course.joint} large />
            <CourseTypePills types={course.types} />
          </View>

          <View style={{ gap: 4 }}>
            <Text style={styles.title} accessibilityRole="header">
              {course.title}
            </Text>
            {meta ? <Text style={styles.meta}>{meta}</Text> : null}
          </View>

          {course.description ? (
            <View style={styles.section}>
              <SectionTitle>{t("About this course")}</SectionTitle>
              <RichContent html={course.description} style={styles.body} selectable />
            </View>
          ) : null}

          {course.joint ? (
            <View style={styles.section}>
              <SectionTitle>{t("Joint course")}</SectionTitle>
              <JointCourseCard sharedWith={sharedWith} />
            </View>
          ) : null}

          {lecturers.length ? (
            <View style={styles.section}>
              <SectionTitle>{lecturers.length > 1 ? t("Lecturers") : t("Lecturer")}</SectionTitle>
              {lecturers.map((l) => (
                <View key={l.id} style={styles.person}>
                  <Avatar
                    sources={l.avatar ? [l.avatar] : []}
                    initials={lecturerInitials(l.name)}
                    size={40}
                    accessibilityLabel={l.name}
                  />
                  <View style={{ flexShrink: 1 }}>
                    <Text style={styles.personName}>{l.name}</Text>
                    <Text style={styles.personRole}>{t("Course lecturer")}</Text>
                  </View>
                </View>
              ))}
            </View>
          ) : null}

          <View style={styles.section}>
            <SectionTitle>{t("Details")}</SectionTitle>
            <View style={styles.details}>
              {course.semester ? (
                <DetailRow icon={<CalendarLine width={18} height={18} color={iconColor} />} label={t("Semester")} value={course.semester} />
              ) : null}
              <DetailRow
                icon={<Star width={18} height={18} color={iconColor} />}
                label={t("Credits")}
                value={tn(credit, "{0} credit", "{0} credits")}
              />
              {course.specialty ? (
                <DetailRow icon={<SchoolLine width={18} height={18} color={iconColor} />} label={t("Specialty")} value={course.specialty} />
              ) : null}
              {course.level ? (
                <DetailRow icon={<Level width={18} height={18} color={iconColor} />} label={t("Level")} value={course.level} />
              ) : null}
              {course.department ? (
                <DetailRow
                  icon={<DepartmentLine width={18} height={18} color={iconColor} />}
                  label={t("Department")}
                  value={course.department}
                />
              ) : null}
            </View>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <TouchableOpacity style={styles.button} accessibilityRole="button" onPress={openMaterials}>
          <Text style={styles.buttonText}>{t("Learning materials")}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.button, styles.plain]} accessibilityRole="button" onPress={close}>
          <Text style={[styles.buttonText, { color: c.textPrimary }]}>{t("Done")}</Text>
        </TouchableOpacity>
      </View>
    </ActionSheet>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
  container: { borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: c.sheet },
  handle: { width: 44, height: 5, backgroundColor: c.border, marginTop: 10 },
  content: { paddingHorizontal: 20, paddingTop: 12, gap: 18 },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  title: { fontFamily: "Poppins_700Bold", fontSize: 21, lineHeight: 29, color: c.textPrimary },
  meta: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.scheme === "dark" ? c.textSecondary : c.textMuted },
  section: { gap: 10 },
  sectionTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.textPrimary },
  body: { fontFamily: "Poppins_400Regular", fontSize: 14, lineHeight: 22, color: c.textSecondary },
  person: { flexDirection: "row", alignItems: "center", gap: 12 },
  personName: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.textPrimary },
  personRole: { fontFamily: "Poppins_400Regular", fontSize: 12, color: c.scheme === "dark" ? c.textSecondary : c.textMuted },
  details: {
    gap: 12,
    padding: 14,
    borderRadius: 16,
    backgroundColor: c.cardMuted,
    borderWidth: 1,
    borderColor: c.border,
  },
  detailRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  detailIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: c.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  detailLabel: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.scheme === "dark" ? c.textSecondary : c.textMuted },
  detailValue: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.textPrimary },
  footer: { paddingHorizontal: 20, paddingTop: 12, gap: 10 },
  button: {
    height: 52,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.primary,
  },
  plain: { backgroundColor: "transparent", borderWidth: 1, borderColor: c.border },
  buttonText: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.onPrimary },
  });
