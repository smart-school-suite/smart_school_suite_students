import { StyleSheet, Text, View } from "react-native";
import { SchoolLine } from "../../assets/icons/SchoolLine";
import { tagTone } from "../../theme/palette";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { TAG_COLORS } from "../../utils/tagColors";
import { getInitials } from "../ui/Avatar";
import Pill from "../home/Pill";
import { t as tr } from "../../i18n/t";

/** "Dr. Ngono Marie" -> "NM" (titles are skipped). */
export const lecturerInitials = (name) =>
  getInitials(null, null, String(name ?? "").replace(/^\s*(dr|prof|mr|mrs|ms|miss|engr)\.?\s+/i, ""));

/** The course code in a small monospaced-looking chip. */
export function CourseCode({ code, large = false }) {
  const styles = useThemedStyles(makeStyles);
  if (!code) return null;
  return (
    <View style={[styles.code, large && styles.codeLarge]}>
      <Text style={[styles.codeText, large && styles.codeTextLarge]}>{code}</Text>
    </View>
  );
}

/** "Joint" tag for a course taken together with other specialties. */
export function JointPill() {
  const tone = tagTone(TAG_COLORS.teal, useColors());
  return <Pill label={tr("Joint")} color={tone.color} backgroundColor={tone.backgroundColor} />;
}

/** The course code, followed by a Joint tag when the course is shared. */
export function CourseCodeRow({ code, joint, large = false }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.codeRow}>
      <CourseCode code={code} large={large} />
      {joint ? <JointPill /> : null}
    </View>
  );
}

/**
 * Who a joint course is shared with. `sharedWith` is [{ id, name, level }]
 * (toSharedWith); when it is empty the card still says the course is joint.
 */
export function JointCourseCard({ sharedWith = [] }) {
  const styles = useThemedStyles(makeStyles);
  const teal = tagTone(TAG_COLORS.teal, useColors());
  return (
    <View style={styles.joint}>
      <Text style={styles.jointText}>
        {sharedWith.length
          ? tr("You take this course together with students from:")
          : tr("You take this course together with students from other specialties.")}
      </Text>
      {sharedWith.map((s) => (
        <View key={s.id} style={styles.sharedRow}>
          <View style={styles.sharedIcon}>
            <SchoolLine width={16} height={16} color={teal.color} />
          </View>
          <Text style={styles.sharedName}>{s.name}</Text>
          {s.level ? <Text style={styles.sharedLevel}>{s.level}</Text> : null}
        </View>
      ))}
    </View>
  );
}

/** One pill per course type, in the type's own colours. */
export function CourseTypePills({ types }) {
  const styles = useThemedStyles(makeStyles);
  const colors = useColors();
  if (!types?.length) return null;
  return (
    <View style={styles.types}>
      {types.map((t) => {
        const tone = tagTone(t, colors);
        return <Pill key={t.id} label={t.label} color={tone.color} backgroundColor={tone.backgroundColor} />;
      })}
    </View>
  );
}

// Colours come from the theme scope (light outside one).
const makeStyles = (c) => StyleSheet.create({
  code: {
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: c.cardMuted,
    borderWidth: 1,
    borderColor: c.border,
  },
  codeLarge: { paddingVertical: 4, paddingHorizontal: 10 },
  codeText: { fontFamily: "Poppins_600SemiBold", fontSize: 12, letterSpacing: 0.6, color: c.textSecondary },
  codeTextLarge: { fontSize: 13 },
  codeRow: { flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 0 },
  types: { flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", gap: 6, flexShrink: 1 },
  joint: {
    gap: 10,
    padding: 14,
    borderRadius: 16,
    backgroundColor: tagTone(TAG_COLORS.teal, c).backgroundColor,
  },
  jointText: { fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 20, color: c.textSecondary },
  sharedRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  sharedIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: c.card,
    alignItems: "center",
    justifyContent: "center",
  },
  sharedName: { flex: 1, fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.textPrimary },
  sharedLevel: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.textMuted },
});
