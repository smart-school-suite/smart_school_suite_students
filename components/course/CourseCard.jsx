import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { Star } from "../../assets/icons/Star";
import { UserLine } from "../../assets/icons/UserLine";
import { colorPrimitives } from "../../constants/theme";
import { formatDuration } from "../../utils/schedule";
import Avatar from "../ui/Avatar";
import { CourseCode, CourseTypePills, lecturerInitials } from "./courseParts";

const c = colorPrimitives;

/** One course: code, type, title, a short description, lecturer and load. */
export default function CourseCard({ course, onPress }) {
  const lecturer = course.lecturers[0];
  const others = course.lecturers.length - 1;
  const lectures = course.sessions.length;
  const load = lectures
    ? `${lectures} lecture${lectures === 1 ? "" : "s"} · ${formatDuration(course.weeklyMinutes)} a week`
    : "Not on the timetable yet";

  return (
    <Pressable
      onPress={onPress}
      // A nested <button> is invalid on web, and the card holds no other button.
      accessibilityRole={Platform.OS === "web" ? undefined : "button"}
      accessibilityLabel={`${course.title}, ${course.code}, ${course.credit} credits`}
      accessibilityHint="Shows the course details"
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.topRow}>
        <CourseCode code={course.code} />
        <CourseTypePills types={course.types} />
      </View>

      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>
          {course.title}
        </Text>
        {course.description ? (
          <Text style={styles.description} numberOfLines={2}>
            {course.description}
          </Text>
        ) : null}
      </View>

      <View style={styles.divider} />

      <View style={styles.footer}>
        {lecturer ? (
          <Avatar
            sources={lecturer.avatar ? [lecturer.avatar] : []}
            initials={lecturerInitials(lecturer.name)}
            size={36}
            accessibilityLabel={lecturer.name}
          />
        ) : (
          <View style={styles.noLecturer}>
            <UserLine width={18} height={18} color={c.light.colorTextMuted} />
          </View>
        )}
        <View style={styles.people}>
          <Text style={lecturer ? styles.lecturer : styles.lecturerPending} numberOfLines={1}>
            {lecturer ? lecturer.name : "Lecturer not assigned yet"}
            {others > 0 ? <Text style={styles.more}>{`  +${others}`}</Text> : null}
          </Text>
          <Text style={styles.load} numberOfLines={1}>
            {load}
          </Text>
        </View>
        <View style={styles.credits}>
          <Star width={14} height={14} color={c.primary[700]} />
          <Text style={styles.creditsText}>
            {course.credit} {course.credit === 1 ? "credit" : "credits"}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 12,
    padding: 16,
    borderRadius: 20,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: c.light.colorBorder,
  },
  cardPressed: { backgroundColor: c.primary[50], borderColor: c.primary[200] },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  body: { gap: 4 },
  title: { fontFamily: "Poppins_700Bold", fontSize: 17, lineHeight: 24, color: c.light.colorTextPrimary },
  description: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 20, color: c.light.colorTextSecondary },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: c.light.colorBorder },
  footer: { flexDirection: "row", alignItems: "center", gap: 10 },
  noLecturer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.light.colorSurface,
    borderWidth: 1,
    borderColor: c.light.colorBorder,
    borderStyle: "dashed",
  },
  people: { flex: 1, minWidth: 0 },
  lecturer: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.light.colorTextPrimary },
  lecturerPending: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.light.colorTextSecondary },
  more: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.light.colorTextMuted },
  load: { fontFamily: "Poppins_400Regular", fontSize: 12, color: c.light.colorTextMuted },
  credits: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: c.primary[50],
  },
  creditsText: { fontFamily: "Poppins_600SemiBold", fontSize: 12, color: c.primary[700] },
});
