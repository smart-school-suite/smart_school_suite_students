import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import ActionSheet, { ScrollView, SheetManager } from "react-native-actions-sheet";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSheetScrollStyle } from "../../hooks/useSheetScrollStyle";
import { CalendarLine } from "../../assets/icons/CalendarLine";
import { authorInitials, labelStyle } from "../../components/home/announcementStyles";
import Pill from "../../components/home/Pill";
import { softTone } from "../../theme/palette";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { timeAgo } from "../../utils/schedule";
import RichContent from "../../components/ui/RichContent";
import { dateLocale, t as tr } from "../../i18n/t";

const formatPosted = (value) => {
  const d = new Date(value);
  if (isNaN(d.getTime())) return null;
  const date = d.toLocaleDateString(dateLocale(), { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  const time = d.toLocaleTimeString(dateLocale(), { hour: "numeric", minute: "2-digit" });
  return `${date}, ${time}`;
};

const formatDay = (value) => {
  const d = value ? new Date(value) : null;
  if (!d || isNaN(d.getTime())) return null;
  return d.toLocaleDateString(dateLocale(), { weekday: "long", day: "numeric", month: "long", year: "numeric" });
};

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
 * Everything about one announcement. Opened with
 * SheetManager.show("announcement-sheet", { payload: announcement }); a
 * `scheme` of "dark" in the payload draws it dark, to match the page.
 */
export default function AnnouncementSheet(props) {
  return (
    <ThemeScope scheme={props?.payload?.scheme === "dark" ? "dark" : "light"}>
      <AnnouncementSheetBody {...props} />
    </ThemeScope>
  );
}

function AnnouncementSheetBody(props) {
  const insets = useSafeAreaInsets();
  const scrollStyle = useSheetScrollStyle();
  const p = useColors();
  const styles = useThemedStyles(makeStyles);
  const a = props?.payload ?? {};
  const label = labelStyle(a.label, a.labelColor);
  const cat = { ...label, ...softTone(label.color, label.backgroundColor, p) };
  const Icon = cat.Filled;
  const posted = formatPosted(a.published_at);
  const expires = formatDay(a.expires_at);
  const tags = Array.isArray(a.tags) ? a.tags : [];
  const iconColor = p.primaryText;

  return (
    <ActionSheet
      id={props.sheetId}
      gestureEnabled
      indicatorStyle={styles.handle}
      containerStyle={styles.container}
    >
      <ScrollView style={scrollStyle} contentContainerStyle={{ paddingBottom: 8 }}>
        <View style={styles.content}>
          <View style={styles.topRow}>
            <Pill
              label={cat.label}
              color={cat.color}
              backgroundColor={cat.backgroundColor}
              icon={<Icon width={14} height={14} color={cat.color} />}
            />
            <Text style={styles.ago}>{timeAgo(a.published_at, new Date())}</Text>
          </View>

          <Text style={styles.title} accessibilityRole="header">
            {a.title}
          </Text>

          <View style={styles.author}>
            {a.category ? (
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{authorInitials(a.category)}</Text>
              </View>
            ) : null}
            <View style={{ flexShrink: 1 }}>
              {a.category ? <Text style={styles.authorName}>{a.category}</Text> : null}
              {posted ? <Text style={styles.authorMeta}>{tr("Published {0}", [posted])}</Text> : null}
            </View>
          </View>

          <View style={styles.divider} />

          <RichContent html={a.contentHtml || a.content} style={styles.body} selectable />

          {tags.length ? (
            <View style={styles.tags}>
              {tags.map((t) => (
                <View key={t} style={styles.tag}>
                  <Text style={styles.tagText}>#{t}</Text>
                </View>
              ))}
            </View>
          ) : null}

          {expires ? (
            <View style={styles.details}>
              <DetailRow
                icon={<CalendarLine width={18} height={18} color={iconColor} />}
                label={tr("Visible until")}
                value={expires}
              />
            </View>
          ) : null}
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <TouchableOpacity
          style={styles.button}
          accessibilityRole="button"
          onPress={() => SheetManager.hide(props.sheetId)}
        >
          <Text style={styles.buttonText}>{tr("Got it")}</Text>
        </TouchableOpacity>
      </View>
    </ActionSheet>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
  container: { borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: c.sheet },
  handle: { width: 44, height: 5, backgroundColor: c.border, marginTop: 10 },
  content: { paddingHorizontal: 20, paddingTop: 12, gap: 14 },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  ago: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.scheme === "dark" ? c.textSecondary : c.textMuted },
  title: { fontFamily: "Poppins_700Bold", fontSize: 21, lineHeight: 29, color: c.textPrimary },
  author: { flexDirection: "row", alignItems: "center", gap: 10 },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: c.avatarBg,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.avatarText },
  authorName: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.textPrimary },
  authorMeta: { fontFamily: "Poppins_400Regular", fontSize: 12, color: c.scheme === "dark" ? c.textSecondary : c.textMuted },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: c.border },
  body: { fontFamily: "Poppins_400Regular", fontSize: 15, lineHeight: 24, color: c.textSecondary },
  details: {
    gap: 12,
    padding: 14,
    borderRadius: 16,
    backgroundColor: c.cardMuted,
    borderWidth: 1,
    borderColor: c.border,
  },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tag: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999, backgroundColor: c.primarySoft },
  tagText: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.primaryText },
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
  footer: { paddingHorizontal: 20, paddingTop: 12 },
  button: {
    height: 52,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.primary,
  },
  buttonText: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.onPrimary },
  });
