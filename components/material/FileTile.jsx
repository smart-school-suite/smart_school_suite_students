import { StyleSheet, Text, View } from "react-native";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";

// The colours people know these files by, readable in light and dark.
const TINT = { pdf: "#dc2626", doc: "#2563eb", docx: "#2563eb", ppt: "#ea580c", pptx: "#ea580c", xls: "#16a34a", xlsx: "#16a34a" };

/** The kind of a file, as a small coloured tile: "PDF". */
export default function FileTile({ extension }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const tint = TINT[extension] ?? c.primary;
  return (
    <View style={[styles.tile, { backgroundColor: `${tint}${c.scheme === "dark" ? "33" : "17"}` }]} accessible={false}>
      <Text style={[styles.text, { color: c.scheme === "dark" ? c.textPrimary : tint }]} maxFontSizeMultiplier={1.2}>
        {String(extension ?? "").toUpperCase()}
      </Text>
    </View>
  );
}

const makeStyles = () =>
  StyleSheet.create({
    tile: { width: 48, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center", flexShrink: 0 },
    text: { fontFamily: "Poppins_700Bold", fontSize: 12, lineHeight: 18 },
  });
