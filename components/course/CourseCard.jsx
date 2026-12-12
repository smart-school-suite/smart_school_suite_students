import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { Star } from "../../assets/icons/Star";
import { UserLine } from "../../assets/icons/UserLine";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import Avatar from "../ui/Avatar";
import { CourseCodeRow, CourseTypePills, lecturerInitials } from "./courseParts";

/** One course: code, type, title, a short description, lecturer and credits. */
export default function CourseCard({ course, onPress }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const lecturer = course.lecturers[0];
  const others = course.lecturers.length - 1;
  const muted = c.scheme === "dark" ? c.textSecondary : c.textMuted;

  return (
    <Pressable
      onPress={onPress}
      // A nested <button> is invalid on web, and the card holds no other button.
      accessibilityRole={Platform.OS === "web" ? undefined : "button"}
      accessibilityLabel={`${course.title}, ${course.code}${course.joint ? ", joint course" : ""}, ${course.credit} credits`}
      accessibilityHint="Shows the course details"
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.topRow}>
        <CourseCodeRow code={course.code} joint={course.joint} />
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
          <>
            <Avatar
              sources={lecturer.avatar ? [lecturer.avatar] : []}
              initials={lecturerInitials(lecturer.name)}
              size={36}
              accessibilityLabel={lecturer.name}
            />
            <View style={styles.people}>
              <Text style={styles.lecturer} numberOfLines={1}>
                {lecturer.name}
                {others > 0 ? <Text style={styles.more}>{`  +${others}`}</Text> : null}
              </Text>
              <Text style={styles.role} numberOfLines={1}>
                Course lecturer
              </Text>
            </View>
          </>
        ) : (
          // Lecturers come from the current timetable, so courses not on it
          // (another semester, or not scheduled yet) have none to show.
          <>
            <View style={styles.noLecturerIcon}>
              <UserLine width={18} height={18} color={muted} />
            </View>
            <View style={styles.people}>
              <Text style={[styles.lecturer, { color: c.textSecondary }]} numberOfLines={1}>
                Lecturer not listed yet
              </Text>
              <Text style={styles.role} numberOfLines={1}>
                Not on the current timetable
              </Text>
            </View>
          </>
        )}
        <View style={styles.credits}>
          <Star width={14} height={14} color={c.primaryText} />
          <Text style={styles.creditsText}>
            {course.credit} {course.credit === 1 ? "credit" : "credits"}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
  card: {
    gap: 12,
    padding: 16,
    borderRadius: 20,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
  },
  cardPressed: { backgroundColor: c.scheme === "dark" ? "#1f1f23" : c.pressed, borderColor: c.primaryBorder },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  body: { gap: 4 },
  title: { fontFamily: "Poppins_700Bold", fontSize: 17, lineHeight: 24, color: c.textPrimary },
  description: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 20, color: c.textSecondary },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: c.border },
  footer: { flexDirection: "row", alignItems: "center", gap: 10 },
  people: { flex: 1, minWidth: 0 },
  noLecturerIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: c.border,
  },
  lecturer: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.textPrimary },
  more: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.scheme === "dark" ? c.textSecondary : c.textMuted },
  role: { fontFamily: "Poppins_400Regular", fontSize: 12, color: c.scheme === "dark" ? c.textSecondary : c.textMuted },
  credits: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: c.primarySoft,
  },
  creditsText: { fontFamily: "Poppins_600SemiBold", fontSize: 12, color: c.primaryText },
  });
