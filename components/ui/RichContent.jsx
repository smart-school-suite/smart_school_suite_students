import { useMemo } from "react";
import { Image, Linking, Platform, StyleSheet, Text, View } from "react-native";
import { useColors } from "../../theme/ThemeScope";
import { parseRichText } from "../../utils/richText";

const MONO = Platform.select({ ios: "Menlo", default: "monospace" });
const HEADING_SIZES = { 1: 20, 2: 18, 3: 16 };

const open = (href) => {
  if (href) Linking.openURL(href).catch(() => {});
};

/**
 * A description written in the admin app's rich text editor, drawn with the
 * app's own text: paragraphs, headings, bold, italic, underline, links, lists,
 * quotes, code and pictures. Plain text shows as paragraphs.
 *
 * `style` is the body text style (font, size, line height, colour); headings,
 * bold and links are derived from it. For a preview cut to a few lines, use
 * richTextToPlain from utils/richText instead.
 */
export default function RichContent({ html, style, gap = 10, selectable = false }) {
  const c = useColors();
  const blocks = useMemo(() => parseRichText(html), [html]);
  const base = StyleSheet.flatten(style) ?? {};
  const fontSize = base.fontSize ?? 14;
  const linkColor = c.scheme === "dark" ? c.primaryText : c.primary;

  if (!blocks.length) return null;

  const runs = (list) =>
    list.map((run, i) => {
      const decoration = [run.underline || run.href ? "underline" : null, run.strike ? "line-through" : null]
        .filter(Boolean)
        .join(" ");
      return (
        <Text
          key={i}
          onPress={run.href ? () => open(run.href) : undefined}
          accessibilityRole={run.href ? "link" : undefined}
          style={[
            run.bold && styles.bold,
            run.italic && styles.italic,
            decoration && { textDecorationLine: decoration },
            run.code && { fontFamily: MONO, fontSize: fontSize * 0.92, backgroundColor: c.chip },
            run.highlight && { backgroundColor: c.warnSoft },
            run.href && { color: linkColor },
          ]}
        >
          {run.text}
        </Text>
      );
    });

  return (
    <View style={{ gap }}>
      {blocks.map((block, i) => {
        let body;
        if (block.type === "rule") {
          body = <View style={[styles.rule, { backgroundColor: c.border }]} />;
        } else if (block.type === "image") {
          body = (
            <Image
              source={{ uri: block.src }}
              accessibilityLabel={block.alt || undefined}
              style={[styles.image, { aspectRatio: block.ratio || 16 / 9, backgroundColor: c.chip }]}
              resizeMode="cover"
            />
          );
        } else if (block.type === "code") {
          body = (
            <View style={[styles.code, { backgroundColor: c.chip }]}>
              <Text selectable={selectable} style={[base, { fontFamily: MONO, fontSize: fontSize * 0.92 }]}>
                {block.text}
              </Text>
            </View>
          );
        } else if (block.type === "item") {
          body = (
            <View style={[styles.item, { paddingLeft: block.depth * 18 }]}>
              <Text style={[base, styles.marker, { minWidth: block.ordered ? fontSize * 1.6 : fontSize }]}>
                {block.ordered ? `${block.index}.` : "•"}
              </Text>
              <Text selectable={selectable} style={[base, styles.itemText]}>
                {runs(block.runs)}
              </Text>
            </View>
          );
        } else {
          const heading = block.type === "heading";
          body = (
            <Text
              selectable={selectable}
              accessibilityRole={heading ? "header" : undefined}
              style={[
                base,
                heading && {
                  fontFamily: "Poppins_700Bold",
                  fontSize: HEADING_SIZES[block.level] ?? fontSize + 1,
                  lineHeight: Math.round((HEADING_SIZES[block.level] ?? fontSize + 1) * 1.4),
                  color: c.textPrimary,
                },
                block.align && { textAlign: block.align },
              ]}
            >
              {runs(block.runs)}
            </Text>
          );
        }
        return block.quote ? (
          <View key={i} style={[styles.quote, { borderLeftColor: c.primaryBorder }]}>
            {body}
          </View>
        ) : (
          <View key={i}>{body}</View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bold: { fontFamily: "Poppins_600SemiBold" },
  italic: { fontStyle: "italic" },
  rule: { height: StyleSheet.hairlineWidth, marginVertical: 4 },
  image: { width: "100%", borderRadius: 12 },
  code: { padding: 12, borderRadius: 10 },
  item: { flexDirection: "row", gap: 6 },
  marker: { textAlign: "right" },
  itemText: { flex: 1 },
  quote: { borderLeftWidth: 3, paddingLeft: 12 },
});
