import { StyleSheet, Text, View } from "react-native";
import { AdditionalFeeFilled } from "../../assets/icons/AdditionalFeeFilled";
import { CheckFilled } from "../../assets/icons/CheckFilled";
import { ClockLine } from "../../assets/icons/ClockLine";
import { WarningFilled } from "../../assets/icons/WarningFilled";
import { colorPrimitives } from "../../constants/theme";
import { dueLabel } from "../../utils/additionalFeeData";

const c = colorPrimitives;

// Colour per fee state: red only for overdue, amber when due within a week,
// calm neutral otherwise, fern once paid.
export const FEE_TONE = {
  overdue: { fg: c.danger[700], bg: c.danger[50], Icon: WarningFilled },
  soon: { fg: "#9a6700", bg: "#fff4d6", Icon: ClockLine },
  open: { fg: c.light.colorTextSecondary, bg: "#eef2f5", Icon: ClockLine },
  noDate: { fg: c.light.colorTextSecondary, bg: "#eef2f5", Icon: ClockLine },
  paid: { fg: c.fern[700], bg: c.fern[50], Icon: CheckFilled },
};

/** "Due in 3 days", "Overdue by 5 days", "Paid" as a small tinted chip. */
export function FeeStatusChip({ fee, large = false, style }) {
  const tone = FEE_TONE[fee.state] ?? FEE_TONE.open;
  const { Icon } = tone;
  const size = large ? 16 : 14;
  return (
    <View style={[styles.chip, large && styles.chipLarge, { backgroundColor: tone.bg }, style]}>
      <Icon width={size} height={size} color={tone.fg} />
      <Text style={[styles.chipText, large && styles.chipTextLarge, { color: tone.fg }]} numberOfLines={1}>
        {dueLabel(fee)}
      </Text>
    </View>
  );
}

/** Square icon tile, tinted by state: red overdue, amber due soon, fern paid. */
export function FeeIcon({ fee, size = 44 }) {
  const tinted = fee.paid || fee.state === "overdue" || fee.state === "soon";
  const tone = FEE_TONE[fee.state] ?? FEE_TONE.open;
  const bg = tinted ? tone.bg : c.primary[50];
  const fg = tinted ? tone.fg : c.primary[700];
  return (
    <View style={[styles.icon, { width: size, height: size, borderRadius: size * 0.3, backgroundColor: bg }]}>
      <AdditionalFeeFilled width={size * 0.5} height={size * 0.5} color={fg} />
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 5,
    paddingVertical: 3,
    paddingHorizontal: 9,
    borderRadius: 999,
  },
  chipLarge: { paddingVertical: 5, paddingHorizontal: 12, gap: 6 },
  chipText: { fontFamily: "Poppins_600SemiBold", fontSize: 12 },
  chipTextLarge: { fontSize: 13 },
  icon: { alignItems: "center", justifyContent: "center" },
});
