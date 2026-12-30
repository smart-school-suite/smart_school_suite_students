import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import { t } from "../../i18n/t";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { formatBytes } from "../../utils/appCache";
import FileTile from "./FileTile";
import MaterialAction, { DownloadState } from "./MaterialAction";

/** "PDF · 2.4 MB" */
export const fileLine = (material) => [String(material.extension ?? "").toUpperCase(), formatBytes(material.size_bytes)].join(" · ");

/** One material: its title, what file it is, and getting it. The card opens its details. */
export default function MaterialCard({ material, saved, active, showCourse = false }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const line = [fileLine(material), showCourse && material.course?.title].filter(Boolean).join(" · ");
  return (
    <Pressable
      onPress={() => SheetManager.show("material-sheet", { payload: { material } })}
      // A nested <button> is invalid on web.
      accessibilityRole={Platform.OS === "web" ? undefined : "button"}
      accessibilityLabel={[material.title, line, saved && t("On your phone")].filter(Boolean).join(", ")}
      style={({ pressed }) => [styles.card, pressed && { backgroundColor: c.pressed }]}
    >
      <View style={styles.row}>
        <FileTile extension={material.extension} />
        <View style={styles.copy}>
          <Text style={styles.title} numberOfLines={2}>
            {material.title}
          </Text>
          <Text style={styles.line} numberOfLines={showCourse ? 2 : 1}>
            {line}
          </Text>
        </View>
        <MaterialAction material={material} saved={saved} active={active} />
      </View>
      {material.description ? (
        <Text style={styles.description} numberOfLines={2}>
          {material.description}
        </Text>
      ) : null}
      <DownloadState active={active} />
    </Pressable>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    card: { gap: 12, padding: 16, borderRadius: 20, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
    row: { flexDirection: "row", alignItems: "center", gap: 14 },
    copy: { flex: 1, minWidth: 0, gap: 2 },
    title: { fontFamily: "Poppins_600SemiBold", fontSize: 16, lineHeight: 23, color: c.textPrimary },
    line: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 19, color: c.textSecondary },
    description: { fontFamily: "Poppins_400Regular", fontSize: 14, lineHeight: 21, color: c.textSecondary },
  });
