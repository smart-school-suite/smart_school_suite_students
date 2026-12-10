import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import ActionSheet, { ScrollView, SheetManager } from "react-native-actions-sheet";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CalendarLine } from "../../assets/icons/CalendarLine";
import { CheckFilled } from "../../assets/icons/CheckFilled";
import { ClockLine } from "../../assets/icons/ClockLine";
import { Hash } from "../../assets/icons/Hash";
import { InfoLine } from "../../assets/icons/InfoLine";
import { FEE_TONE, FeeIcon, FeeStatusChip } from "../../components/fees/feeParts";
import { colorPrimitives } from "../../constants/theme";
import { dueLabel, formatDay } from "../../utils/additionalFeeData";
import { formatAmount } from "../../utils/student";

const c = colorPrimitives;

function DetailRow({ icon, label, value, caption, captionColor }) {
  return (
    <View style={styles.detailRow}>
      <View style={styles.detailIcon}>{icon}</View>
      <View style={{ flexShrink: 1 }}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue}>{value}</Text>
        {caption ? <Text style={[styles.detailCaption, captionColor && { color: captionColor }]}>{caption}</Text> : null}
      </View>
    </View>
  );
}

/**
 * One additional fee. Opened with
 * SheetManager.show("additional-fee-sheet", { payload: { fee, currency } }),
 * where `fee` comes from utils/additionalFeeData.toFee.
 */
export default function AdditionalFeeSheet(props) {
  const insets = useSafeAreaInsets();
  const fee = props?.payload?.fee;
  const currency = props?.payload?.currency ?? "FCFA";
  if (!fee) return null;

  const tone = FEE_TONE[fee.state] ?? FEE_TONE.open;
  const iconColor = c.primary[700];
  const urgent = fee.state === "overdue" || fee.state === "soon";

  return (
    <ActionSheet id={props.sheetId} gestureEnabled indicatorStyle={styles.handle} containerStyle={styles.container}>
      <ScrollView style={{ maxHeight: 640 }} contentContainerStyle={{ paddingBottom: 8 }}>
        <View style={styles.content}>
          <View style={styles.topRow}>
            <FeeIcon fee={fee} size={48} />
            <FeeStatusChip fee={fee} large />
          </View>

          <View style={{ gap: 4 }}>
            <Text style={styles.title} accessibilityRole="header">
              {fee.title}
            </Text>
            <Text style={styles.amount}>
              {formatAmount(fee.amount)}
              <Text style={styles.currency}> {currency}</Text>
            </Text>
          </View>

          {fee.reason ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle} accessibilityRole="header">
                What it&apos;s for
              </Text>
              <Text style={styles.reason}>{fee.reason}</Text>
            </View>
          ) : null}

          <View style={styles.details}>
            {fee.paid ? (
              <DetailRow
                icon={<CheckFilled width={18} height={18} color={c.fern[700]} />}
                label="Paid on"
                value={fee.updatedAt ? formatDay(fee.updatedAt, true) : "Paid"}
                caption={fee.dueDate ? `Was due ${formatDay(fee.dueDate, true)}` : null}
              />
            ) : (
              <DetailRow
                icon={<ClockLine width={18} height={18} color={urgent ? tone.fg : iconColor} />}
                label="Due date"
                value={fee.dueDate ? formatDay(fee.dueDate, true) : "No due date set"}
                caption={fee.dueDate ? dueLabel(fee) : "Pay it when you can"}
                captionColor={urgent ? tone.fg : null}
              />
            )}
            <DetailRow
              icon={<CalendarLine width={18} height={18} color={iconColor} />}
              label="Billed on"
              value={fee.billedAt ? formatDay(fee.billedAt, true) : "—"}
            />
            <DetailRow
              icon={<InfoLine width={18} height={18} color={iconColor} />}
              label="Category"
              value={fee.title}
              caption={fee.description || null}
            />
            <DetailRow
              icon={<Hash width={18} height={18} color={iconColor} />}
              label="Reference"
              value={fee.id.toUpperCase()}
            />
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
        <TouchableOpacity style={styles.button} accessibilityRole="button" onPress={() => SheetManager.hide(props.sheetId)}>
          <Text style={styles.buttonText}>Done</Text>
        </TouchableOpacity>
      </View>
    </ActionSheet>
  );
}

const styles = StyleSheet.create({
  container: { borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: "#ffffff" },
  handle: { width: 44, height: 5, backgroundColor: c.light.colorBorder, marginTop: 10 },
  content: { paddingHorizontal: 20, paddingTop: 12, gap: 18 },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  title: { fontFamily: "Poppins_700Bold", fontSize: 21, lineHeight: 29, color: c.light.colorTextPrimary },
  amount: { fontFamily: "Poppins_700Bold", fontSize: 28, lineHeight: 38, color: c.light.colorTextPrimary },
  currency: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.light.colorTextSecondary },
  section: { gap: 6 },
  sectionTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.light.colorTextPrimary },
  reason: { fontFamily: "Poppins_400Regular", fontSize: 14, lineHeight: 22, color: c.light.colorTextSecondary },
  details: {
    gap: 14,
    padding: 14,
    borderRadius: 16,
    backgroundColor: c.light.colorSurface,
    borderWidth: 1,
    borderColor: c.light.colorBorder,
  },
  detailRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  detailIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: c.primary[50],
    alignItems: "center",
    justifyContent: "center",
  },
  detailLabel: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.light.colorTextMuted },
  detailValue: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.light.colorTextPrimary },
  detailCaption: { fontFamily: "Poppins_400Regular", fontSize: 12, color: c.light.colorTextSecondary },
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
    height: 52,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.light.colorPrimary,
  },
  buttonText: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: "#ffffff" },
});
