import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import ActionSheet, { ScrollView, SheetManager } from "react-native-actions-sheet";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DepartmentLine } from "../../assets/icons/DepartmentLine";
import { Level } from "../../assets/icons/Level";
import { Location } from "../../assets/icons/Location";
import { SchoolLine } from "../../assets/icons/SchoolLine";
import { UserLine } from "../../assets/icons/UserLine";
import { CourseCode, CourseTypePills, lecturerInitials } from "../../components/course/courseParts";
import Avatar from "../../components/ui/Avatar";
import { colorPrimitives } from "../../constants/theme";
import { clockLabel, dayLabel } from "../../utils/courseData";
import { formatDuration } from "../../utils/schedule";

const c = colorPrimitives;

function Stat({ value, label }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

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

function Lecture({ session }) {
  const isLab = (session.hall_types ?? []).some((t) => /lab/i.test(String(t)));
  return (
    <View style={styles.lecture}>
      <View style={styles.day}>
        <Text style={styles.dayText}>{dayLabel(session.day).slice(0, 3)}</Text>
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text style={styles.lectureTime}>
          {clockLabel(session.start_time)} – {clockLabel(session.end_time)}
          <Text style={styles.lectureLength}>{`  ·  ${formatDuration(session.minutes)}`}</Text>
        </Text>
        {session.hall_name ? (
          <View style={styles.hallRow}>
            <Location width={14} height={14} color={c.light.colorTextMuted} />
            <Text style={styles.hall} numberOfLines={1}>
              {session.hall_name}
              {session.hall_location ? ` · ${session.hall_location}` : ""}
            </Text>
          </View>
        ) : null}
      </View>
      {isLab ? (
        <View style={styles.lab}>
          <Text style={styles.labText}>Lab</Text>
        </View>
      ) : null}
    </View>
  );
}

/** Everything about one course. Opened with SheetManager.show("course-sheet", { payload: course }). */
export default function CourseSheet(props) {
  const insets = useSafeAreaInsets();
  const course = props?.payload ?? {};
  const sessions = Array.isArray(course.sessions) ? course.sessions : [];
  const lecturers = Array.isArray(course.lecturers) ? course.lecturers : [];
  const credit = Number(course.credit) || 0;
  const meta = [course.semester, course.specialty, course.level].filter(Boolean).join(" · ");
  const iconColor = c.primary[700];

  return (
    <ActionSheet id={props.sheetId} gestureEnabled indicatorStyle={styles.handle} containerStyle={styles.container}>
      <ScrollView style={{ maxHeight: 640 }} contentContainerStyle={{ paddingBottom: 8 }}>
        <View style={styles.content}>
          <View style={styles.topRow}>
            <CourseCode code={course.code} large />
            <CourseTypePills types={course.types} />
          </View>

          <View style={{ gap: 4 }}>
            <Text style={styles.title} accessibilityRole="header">
              {course.title}
            </Text>
            {meta ? <Text style={styles.meta}>{meta}</Text> : null}
          </View>

          <View style={styles.stats}>
            <Stat value={credit} label={credit === 1 ? "Credit" : "Credits"} />
            <View style={styles.statDivider} />
            <Stat value={sessions.length || "—"} label="Lectures / week" />
            <View style={styles.statDivider} />
            <Stat value={sessions.length ? formatDuration(course.weeklyMinutes ?? 0) : "—"} label="Hours / week" />
          </View>

          {course.description ? (
            <View style={styles.section}>
              <SectionTitle>About this course</SectionTitle>
              <Text style={styles.body} selectable>
                {course.description}
              </Text>
            </View>
          ) : null}

          <View style={styles.section}>
            <SectionTitle>{lecturers.length > 1 ? "Lecturers" : "Lecturer"}</SectionTitle>
            {lecturers.length ? (
              lecturers.map((l) => (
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
              ))
            ) : (
              <View style={styles.person}>
                <View style={styles.noLecturer}>
                  <UserLine width={18} height={18} color={c.light.colorTextMuted} />
                </View>
                <Text style={styles.muted}>Lecturer to be announced with the timetable.</Text>
              </View>
            )}
          </View>

          <View style={styles.section}>
            <SectionTitle>Weekly lectures</SectionTitle>
            {sessions.length ? (
              <View style={styles.lectures}>
                {sessions.map((s, i) => (
                  <View key={s.id ?? i}>
                    {i > 0 ? <View style={styles.lectureDivider} /> : null}
                    <Lecture session={s} />
                  </View>
                ))}
              </View>
            ) : (
              <View style={styles.empty}>
                <Text style={styles.muted}>
                  This course isn&apos;t on the timetable yet. Lectures will show here once it is published.
                </Text>
              </View>
            )}
          </View>

          {course.specialty || course.level || course.department ? (
            <View style={styles.section}>
              <SectionTitle>Programme</SectionTitle>
              <View style={styles.details}>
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
          ) : null}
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
  stats: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: c.primary[50],
  },
  stat: { flex: 1, alignItems: "center", gap: 2 },
  statValue: { fontFamily: "Poppins_700Bold", fontSize: 18, color: c.primary[800] },
  statLabel: { fontFamily: "Poppins_500Medium", fontSize: 11, color: c.light.colorTextSecondary },
  statDivider: { width: 1, alignSelf: "stretch", backgroundColor: c.primary[100] },
  section: { gap: 10 },
  sectionTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.light.colorTextPrimary },
  body: { fontFamily: "Poppins_400Regular", fontSize: 14, lineHeight: 22, color: c.light.colorTextSecondary },
  person: { flexDirection: "row", alignItems: "center", gap: 12 },
  personName: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.light.colorTextPrimary },
  personRole: { fontFamily: "Poppins_400Regular", fontSize: 12, color: c.light.colorTextMuted },
  noLecturer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: c.light.colorBorder,
  },
  muted: { flexShrink: 1, fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 20, color: c.light.colorTextMuted },
  lectures: {
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.light.colorBorder,
  },
  lecture: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 },
  lectureDivider: { height: StyleSheet.hairlineWidth, backgroundColor: c.light.colorBorder },
  day: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.primary[50],
  },
  dayText: { fontFamily: "Poppins_700Bold", fontSize: 13, color: c.primary[700] },
  lectureTime: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.light.colorTextPrimary },
  lectureLength: { fontFamily: "Poppins_400Regular", fontSize: 12, color: c.light.colorTextMuted },
  hallRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  hall: { flexShrink: 1, fontFamily: "Poppins_400Regular", fontSize: 12, color: c.light.colorTextSecondary },
  lab: { paddingVertical: 3, paddingHorizontal: 8, borderRadius: 999, backgroundColor: "#bcdee5" },
  labText: { fontFamily: "Poppins_600SemiBold", fontSize: 11, color: "#3d889d" },
  empty: {
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: c.light.colorBorder,
  },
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
