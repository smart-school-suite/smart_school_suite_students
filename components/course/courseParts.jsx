import { StyleSheet, Text, View } from "react-native";
import { colorPrimitives } from "../../constants/theme";
import { getInitials } from "../ui/Avatar";
import Pill from "../home/Pill";

const c = colorPrimitives;

/** "Dr. Ngono Marie" -> "NM" (titles are skipped). */
export const lecturerInitials = (name) =>
  getInitials(null, null, String(name ?? "").replace(/^\s*(dr|prof|mr|mrs|ms|miss|engr)\.?\s+/i, ""));

/** The course code in a small monospaced-looking chip. */
export function CourseCode({ code, large = false }) {
  if (!code) return null;
  return (
    <View style={[styles.code, large && styles.codeLarge]}>
      <Text style={[styles.codeText, large && styles.codeTextLarge]}>{code}</Text>
    </View>
  );
}

/** One pill per course type, in the type's own colours. */
export function CourseTypePills({ types }) {
  if (!types?.length) return null;
  return (
    <View style={styles.types}>
      {types.map((t) => (
        <Pill key={t.id} label={t.label} color={t.color} backgroundColor={t.backgroundColor} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  code: {
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: c.light.colorSurface,
    borderWidth: 1,
    borderColor: c.light.colorBorder,
  },
  codeLarge: { paddingVertical: 4, paddingHorizontal: 10 },
  codeText: { fontFamily: "Poppins_600SemiBold", fontSize: 12, letterSpacing: 0.6, color: c.light.colorTextSecondary },
  codeTextLarge: { fontSize: 13 },
  types: { flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", gap: 6, flexShrink: 1 },
});
