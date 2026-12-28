import { Pressable, StyleSheet, Text, View } from "react-native";
import ActionSheet, { ScrollView, SheetManager } from "react-native-actions-sheet";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSheetScrollStyle } from "../../hooks/useSheetScrollStyle";
import { InfoLine } from "../../assets/icons/InfoLine";
import { FeeIcon, FeeStatusChip, feeTone } from "../../components/fees/feeParts";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { dueLabel, formatDay } from "../../utils/additionalFeeData";
import { formatAmount } from "../../utils/student";
import RichContent from "../../components/ui/RichContent";
import { richTextToPlain } from "../../utils/richText";
import { t } from "../../i18n/t";

/**
 * One additional fee. Opened with
 * SheetManager.show("additional-fee-sheet", { payload: { fee, currency, scheme } }),
 * where `scheme` ("dark" or "light") matches the page it was opened from and
 * `fee` comes from utils/additionalFeeData.toFee. Laid out like the
 * transaction receipt: the amount up top, then what it is for, then details.
 */
export default function AdditionalFeeSheet(props) {
  return (
    <ThemeScope scheme={props?.payload?.scheme === "dark" ? "dark" : "light"}>
      <AdditionalFeeSheetBody {...props} />
    </ThemeScope>
  );
}

function AdditionalFeeSheetBody(props) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const scrollStyle = useSheetScrollStyle();
  const fee = props?.payload?.fee;
  const currency = props?.payload?.currency ?? "FCFA";
  if (!fee) return null;

  const tone = feeTone(fee.state, c);
  const urgent = fee.state === "overdue" || fee.state === "soon";

  const details = [
    fee.paid
      ? { label: t("Paid on"), value: fee.updatedAt ? formatDay(fee.updatedAt, true) : t("Paid") }
      : {
          label: t("Due date"),
          value: fee.dueDate ? formatDay(fee.dueDate, true) : t("No due date"),
          caption: fee.dueDate ? dueLabel(fee) : t("Pay it when you can"),
          captionColor: urgent ? tone.fg : null,
        },
    fee.paid && fee.dueDate ? { label: t("Was due"), value: formatDay(fee.dueDate, true) } : null,
    { label: t("Billed on"), value: fee.billedAt ? formatDay(fee.billedAt, true) : null },
    { label: t("Category"), value: fee.title },
    { label: t("Reference"), value: fee.id ? fee.id.toUpperCase() : null, selectable: true },
  ].filter((d) => d && d.value);

  return (
    <ActionSheet id={props.sheetId} gestureEnabled indicatorStyle={styles.handle} containerStyle={styles.container}>
      <ScrollView style={scrollStyle} contentContainerStyle={{ paddingBottom: 8 }}>
        <View style={styles.content}>
          <View style={styles.hero}>
            <FeeIcon fee={fee} size={56} />
            <Text style={styles.title} accessibilityRole="header">
              {fee.title}
            </Text>
            <Text style={styles.amount} accessibilityLabel={`${formatAmount(fee.amount)} ${currency}`}>
              {formatAmount(fee.amount)}
              <Text style={styles.currency}> {currency}</Text>
            </Text>
            <FeeStatusChip fee={fee} large style={{ alignSelf: "center", marginTop: 6 }} />
          </View>

          {fee.reason || fee.description ? (
            <View style={styles.about}>
              <Text style={styles.aboutLabel}>{t("What it's for")}</Text>
              {fee.reason ? <Text style={styles.reason}>{fee.reason}</Text> : null}
              {fee.description && richTextToPlain(fee.description) !== fee.reason ? (
                <RichContent html={fee.description} style={styles.description} gap={6} />
              ) : null}
            </View>
          ) : null}

          <View style={styles.details}>
            {details.map((d, i) => (
              <View key={d.label} style={[styles.detail, i < details.length - 1 && styles.divider]}>
                <Text style={styles.detailLabel}>{d.label}</Text>
                <View style={styles.detailEnd}>
                  <Text style={styles.detailValue} selectable={d.selectable} numberOfLines={2}>
                    {d.value}
                  </Text>
                  {d.caption ? (
                    <Text style={[styles.detailCaption, d.captionColor && { color: d.captionColor }]}>{d.caption}</Text>
                  ) : null}
                </View>
              </View>
            ))}
          </View>

          {!fee.paid ? (
            <View style={styles.note}>
              <InfoLine width={18} height={18} color={c.primaryText} />
              <Text style={styles.noteText}>{t("Pay at your school's finance office and quote the reference above. It shows as paid here once the payment is recorded.")}</Text>
            </View>
          ) : null}
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <Pressable
          onPress={() => SheetManager.hide(props.sheetId)}
          accessibilityRole="button"
          style={({ pressed }) => [styles.button, pressed && { backgroundColor: c.pressed }]}
        >
          <Text style={styles.buttonText}>{t("Done")}</Text>
        </Pressable>
      </View>
    </ActionSheet>
  );
}

const makeStyles = (c) => {
  const muted = c.scheme === "dark" ? c.textSecondary : c.textMuted;
  return StyleSheet.create({
    container: { borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: c.sheet },
    handle: { width: 44, height: 5, backgroundColor: c.border, marginTop: 10 },
    content: { paddingHorizontal: 20, paddingTop: 20, gap: 20 },
    hero: { alignItems: "center", gap: 4 },
    title: {
      marginTop: 10,
      fontFamily: "Poppins_600SemiBold",
      fontSize: 15,
      lineHeight: 22,
      textAlign: "center",
      color: c.textSecondary,
    },
    amount: { fontFamily: "Poppins_700Bold", fontSize: 30, lineHeight: 40, color: c.textPrimary },
    currency: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.textSecondary },
    about: { gap: 4 },
    aboutLabel: {
      fontFamily: "Poppins_500Medium",
      fontSize: 12,
      letterSpacing: 0.8,
      textTransform: "uppercase",
      color: c.textSecondary,
    },
    reason: { fontFamily: "Poppins_400Regular", fontSize: 14, lineHeight: 22, color: c.textPrimary },
    description: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 20, color: c.textSecondary },
    details: {
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.cardMuted,
      paddingHorizontal: 14,
    },
    detail: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 16, minHeight: 46, paddingVertical: 10 },
    divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
    detailLabel: { fontFamily: "Poppins_400Regular", fontSize: 13, color: c.textSecondary },
    detailEnd: { flexShrink: 1, alignItems: "flex-end" },
    detailValue: { textAlign: "right", fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.textPrimary },
    detailCaption: { textAlign: "right", fontFamily: "Poppins_500Medium", fontSize: 12, color: c.textSecondary },
    note: {
      flexDirection: "row",
      gap: 10,
      padding: 14,
      borderRadius: 16,
      backgroundColor: c.primarySoft,
    },
    noteText: { flex: 1, fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 20, color: c.noteText },
    footer: { paddingHorizontal: 20, paddingTop: 12 },
    button: {
      height: 48,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: c.border,
      alignItems: "center",
      justifyContent: "center",
    },
    buttonText: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.textPrimary },
  });
};
