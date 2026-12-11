import { Pressable, StyleSheet, Text, View } from "react-native";
import ActionSheet, { ScrollView, SheetManager } from "react-native-actions-sheet";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { InfoLine } from "../../assets/icons/InfoLine";
import { FEE_TONE, FeeIcon, FeeStatusChip } from "../../components/fees/feeParts";
import { colorPrimitives as c } from "../../constants/theme";
import { dueLabel, formatDay } from "../../utils/additionalFeeData";
import { formatAmount } from "../../utils/student";

/**
 * One additional fee. Opened with
 * SheetManager.show("additional-fee-sheet", { payload: { fee, currency } }),
 * where `fee` comes from utils/additionalFeeData.toFee. Laid out like the
 * transaction receipt: the amount up top, then what it is for, then details.
 */
export default function AdditionalFeeSheet(props) {
  const insets = useSafeAreaInsets();
  const fee = props?.payload?.fee;
  const currency = props?.payload?.currency ?? "FCFA";
  if (!fee) return null;

  const tone = FEE_TONE[fee.state] ?? FEE_TONE.open;
  const urgent = fee.state === "overdue" || fee.state === "soon";

  const details = [
    fee.paid
      ? { label: "Paid on", value: fee.updatedAt ? formatDay(fee.updatedAt, true) : "Paid" }
      : {
          label: "Due date",
          value: fee.dueDate ? formatDay(fee.dueDate, true) : "No due date",
          caption: fee.dueDate ? dueLabel(fee) : "Pay it when you can",
          captionColor: urgent ? tone.fg : null,
        },
    fee.paid && fee.dueDate ? { label: "Was due", value: formatDay(fee.dueDate, true) } : null,
    { label: "Billed on", value: fee.billedAt ? formatDay(fee.billedAt, true) : null },
    { label: "Category", value: fee.title },
    { label: "Reference", value: fee.id ? fee.id.toUpperCase() : null, selectable: true },
  ].filter((d) => d && d.value);

  return (
    <ActionSheet id={props.sheetId} gestureEnabled indicatorStyle={styles.handle} containerStyle={styles.container}>
      <ScrollView style={{ maxHeight: 640 }} contentContainerStyle={{ paddingBottom: 8 }}>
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
              <Text style={styles.aboutLabel}>What it&apos;s for</Text>
              {fee.reason ? <Text style={styles.reason}>{fee.reason}</Text> : null}
              {fee.description && fee.description !== fee.reason ? (
                <Text style={styles.description}>{fee.description}</Text>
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
              <InfoLine width={18} height={18} color={c.primary[700]} />
              <Text style={styles.noteText}>
                Pay at your school&apos;s finance office and quote the reference above. It shows as paid here once the
                payment is recorded.
              </Text>
            </View>
          ) : null}
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <Pressable
          onPress={() => SheetManager.hide(props.sheetId)}
          accessibilityRole="button"
          style={({ pressed }) => [styles.button, pressed && { backgroundColor: c.primary[50] }]}
        >
          <Text style={styles.buttonText}>Done</Text>
        </Pressable>
      </View>
    </ActionSheet>
  );
}

const styles = StyleSheet.create({
  container: { borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: "#ffffff" },
  handle: { width: 44, height: 5, backgroundColor: c.light.colorBorder, marginTop: 10 },
  content: { paddingHorizontal: 20, paddingTop: 20, gap: 20 },
  hero: { alignItems: "center", gap: 4 },
  title: {
    marginTop: 10,
    fontFamily: "Poppins_600SemiBold",
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
    color: c.light.colorTextSecondary,
  },
  amount: { fontFamily: "Poppins_700Bold", fontSize: 30, lineHeight: 40, color: c.light.colorTextPrimary },
  currency: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.light.colorTextSecondary },
  about: { gap: 4 },
  aboutLabel: {
    fontFamily: "Poppins_500Medium",
    fontSize: 12,
    letterSpacing: 0.8,
    textTransform: "uppercase",
    color: c.light.colorTextSecondary,
  },
  reason: { fontFamily: "Poppins_400Regular", fontSize: 14, lineHeight: 22, color: c.light.colorTextPrimary },
  description: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 20, color: c.light.colorTextSecondary },
  details: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.light.colorBorder,
    backgroundColor: c.light.colorSurface,
    paddingHorizontal: 14,
  },
  detail: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 16, minHeight: 46, paddingVertical: 10 },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.light.colorBorder },
  detailLabel: { fontFamily: "Poppins_400Regular", fontSize: 13, color: c.light.colorTextSecondary },
  detailEnd: { flexShrink: 1, alignItems: "flex-end" },
  detailValue: { textAlign: "right", fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.light.colorTextPrimary },
  detailCaption: { textAlign: "right", fontFamily: "Poppins_500Medium", fontSize: 12, color: c.light.colorTextSecondary },
  note: {
    flexDirection: "row",
    gap: 10,
    padding: 14,
    borderRadius: 16,
    backgroundColor: c.primary[50],
  },
  noteText: { flex: 1, fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 20, color: c.primary[800] },
  footer: { paddingHorizontal: 20, paddingTop: 12 },
  button: {
    height: 48,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: c.light.colorBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.light.colorTextPrimary },
});
