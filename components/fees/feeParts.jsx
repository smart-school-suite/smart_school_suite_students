import { StyleSheet, Text, View } from "react-native";
import { AdditionalFeeFilled } from "../../assets/icons/AdditionalFeeFilled";
import { CheckFilled } from "../../assets/icons/CheckFilled";
import { ClockLine } from "../../assets/icons/ClockLine";
import { WarningFilled } from "../../assets/icons/WarningFilled";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { dueLabel } from "../../utils/additionalFeeData";

/**
 * Colour per fee state, for the palette in scope: red only for overdue, amber
 * when due within a week, calm neutral otherwise, fern once paid.
 */
export const feeTone = (state, c) => {
  const neutral = { fg: c.textSecondary, bg: c.chip, Icon: ClockLine };
  return (
    {
      overdue: { fg: c.dangerStrong, bg: c.dangerSoft, Icon: WarningFilled },
      soon: { fg: c.warnText, bg: c.warnSoft, Icon: ClockLine },
      open: neutral,
      noDate: neutral,
      paid: { fg: c.successText, bg: c.successSoft, Icon: CheckFilled },
    }[state] ?? neutral
  );
};

/** "Due in 3 days", "Overdue by 5 days", "Paid" as a small tinted chip. */
export function FeeStatusChip({ fee, large = false, style }) {
  const styles = useThemedStyles(makeStyles);
  const tone = feeTone(fee.state, useColors());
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
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const tinted = fee.paid || fee.state === "overdue" || fee.state === "soon";
  const tone = feeTone(fee.state, c);
  const bg = tinted ? tone.bg : c.primarySoft;
  const fg = tinted ? tone.fg : c.primaryText;
  return (
    <View style={[styles.icon, { width: size, height: size, borderRadius: size * 0.3, backgroundColor: bg }]}>
      <AdditionalFeeFilled width={size * 0.5} height={size * 0.5} color={fg} />
    </View>
  );
}

const makeStyles = () =>
  StyleSheet.create({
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
