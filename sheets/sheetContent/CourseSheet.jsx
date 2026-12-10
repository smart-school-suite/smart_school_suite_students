import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import ActionSheet, { ScrollView, SheetManager } from "react-native-actions-sheet";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DepartmentLine } from "../../assets/icons/DepartmentLine";
import { Level } from "../../assets/icons/Level";
import { CalendarLine } from "../../assets/icons/CalendarLine";
import { SchoolLine } from "../../assets/icons/SchoolLine";
import { Star } from "../../assets/icons/Star";
import { CourseCodeRow, CourseTypePills, lecturerInitials } from "../../components/course/courseParts";
import Avatar from "../../components/ui/Avatar";
import { colorPrimitives } from "../../constants/theme";
import { TAG_COLORS } from "../../utils/tagColors";

const c = colorPrimitives;

function SectionTitle({ children }) {
  return (
    <Text style={styles.sectionTitle} accessibilityRole="header">
      {children}
    </Text>
  );
}

function DetailRow({ icon, label, value }) {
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

/** Everything about one course. Opened with SheetManager.show("course-sheet", { payload: course }). */
export default function CourseSheet(props) {
  const insets = useSafeAreaInsets();
  const course = props?.payload ?? {};
  const lecturers = Array.isArray(course.lecturers) ? course.lecturers : [];
  const credit = Number(course.credit) || 0;
  const meta = [course.semester, `${credit} ${credit === 1 ? "credit" : "credits"}`].filter(Boolean).join(" · ");
  const iconColor = c.primary[700];
  const sharedWith = Array.isArray(course.sharedWith) ? course.sharedWith : [];

  return (
    <ActionSheet id={props.sheetId} gestureEnabled indicatorStyle={styles.handle} containerStyle={styles.container}>
      <ScrollView style={{ maxHeight: 640 }} contentContainerStyle={{ paddingBottom: 8 }}>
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
              <SectionTitle>About this course</SectionTitle>
              <Text style={styles.body} selectable>
                {course.description}
              </Text>
            </View>
          ) : null}

          {course.joint ? (
            <View style={styles.section}>
              <SectionTitle>Joint course</SectionTitle>
              <View style={styles.joint}>
                <Text style={styles.jointText}>
                  {sharedWith.length
                    ? "You take this course together with students from:"
                    : "You take this course together with students from other specialties."}
                </Text>
                {sharedWith.map((s) => (
                  <View key={s.id} style={styles.sharedRow}>
                    <View style={styles.sharedIcon}>
                      <SchoolLine width={16} height={16} color={TAG_COLORS.teal.color} />
                    </View>
                    <Text style={styles.sharedName}>{s.name}</Text>
                    {s.level ? <Text style={styles.sharedLevel}>{s.level}</Text> : null}
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {lecturers.length ? (
            <View style={styles.section}>
              <SectionTitle>{lecturers.length > 1 ? "Lecturers" : "Lecturer"}</SectionTitle>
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
                    <Text style={styles.personRole}>Course lecturer</Text>
                  </View>
                </View>
              ))}
            </View>
          ) : null}

          <View style={styles.section}>
            <SectionTitle>Details</SectionTitle>
            <View style={styles.details}>
              {course.semester ? (
                <DetailRow icon={<CalendarLine width={18} height={18} color={iconColor} />} label="Semester" value={course.semester} />
              ) : null}
              <DetailRow
                icon={<Star width={18} height={18} color={iconColor} />}
                label="Credits"
                value={`${credit} ${credit === 1 ? "credit" : "credits"}`}
              />
              {course.specialty ? (
                <DetailRow icon={<SchoolLine width={18} height={18} color={iconColor} />} label="Specialty" value={course.specialty} />
              ) : null}
              {course.level ? (
                <DetailRow icon={<Level width={18} height={18} color={iconColor} />} label="Level" value={course.level} />
              ) : null}
              {course.department ? (
                <DetailRow
                  icon={<DepartmentLine width={18} height={18} color={iconColor} />}
                  label="Department"
                  value={course.department}
                />
              ) : null}
            </View>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <TouchableOpacity style={styles.button} accessibilityRole="button" onPress={() => SheetManager.hide(props.sheetId)}>
          <Text style={styles.buttonText}>Done</Text>
        </TouchableOpacity>
      </View>
    </ActionSheet>
  );
}

const styles = StyleSheet.create({
  container: { borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: "#ffffff" },
  handle: { width: 44, height: 5, backgroundColor: c.light.colorBorder, marginTop: 10 },
  content: { paddingHorizontal: 20, paddingTop: 12, gap: 18 },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  title: { fontFamily: "Poppins_700Bold", fontSize: 21, lineHeight: 29, color: c.light.colorTextPrimary },
  meta: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.light.colorTextMuted },
  section: { gap: 10 },
  sectionTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.light.colorTextPrimary },
  body: { fontFamily: "Poppins_400Regular", fontSize: 14, lineHeight: 22, color: c.light.colorTextSecondary },
  person: { flexDirection: "row", alignItems: "center", gap: 12 },
  personName: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.light.colorTextPrimary },
  personRole: { fontFamily: "Poppins_400Regular", fontSize: 12, color: c.light.colorTextMuted },
  details: {
    gap: 12,
    padding: 14,
    borderRadius: 16,
    backgroundColor: c.light.colorSurface,
    borderWidth: 1,
    borderColor: c.light.colorBorder,
  },
  detailRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  detailIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: c.primary[50],
    alignItems: "center",
    justifyContent: "center",
  },
  detailLabel: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.light.colorTextMuted },
  detailValue: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.light.colorTextPrimary },
  joint: {
    gap: 10,
    padding: 14,
    borderRadius: 16,
    backgroundColor: TAG_COLORS.teal.backgroundColor,
  },
  jointText: { fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 20, color: c.light.colorTextSecondary },
  sharedRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  sharedIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
  },
  sharedName: { flex: 1, fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.light.colorTextPrimary },
  sharedLevel: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.light.colorTextMuted },
  footer: { paddingHorizontal: 20, paddingTop: 12 },
  button: {
    height: 52,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.light.colorPrimary,
  },
  buttonText: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: "#ffffff" },
});
