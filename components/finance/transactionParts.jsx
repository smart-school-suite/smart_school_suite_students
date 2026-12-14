import { StyleSheet, View } from "react-native";
import { AdditionalFeeFilled } from "../../assets/icons/AdditionalFeeFilled";
import { TuitionFeeFilled } from "../../assets/icons/TuitionFeeFilled";
import { UserPlusFilled } from "../../assets/icons/UserPlusFilled";
import { colorPrimitives as p } from "../../constants/theme";
import { useColors } from "../../theme/ThemeScope";

/**
 * One colour and icon per kind of payment, shared by the list, bar and
 * receipt, for the palette in scope (`c`).
 */
export const kindStyle = (kind, c) => {
  const dark = c.scheme === "dark";
  const styles = {
    tuition: { icon: TuitionFeeFilled, tint: c.primarySoft, color: c.primaryText, bar: c.primary },
    registration: { icon: UserPlusFilled, tint: c.successSoft, color: c.successText, bar: c.success },
    additional: {
      icon: AdditionalFeeFilled,
      tint: dark ? "rgba(52, 200, 220, 0.16)" : p.info[50],
      color: dark ? p.info[300] : p.info[500],
      bar: dark ? p.info[400] : p.info[300],
    },
  };
  return styles[kind] ?? styles.additional;
};

export function TransactionIcon({ kind, size = 40 }) {
  const style = kindStyle(kind, useColors());
  const Icon = style.icon;
  const glyph = Math.round(size * 0.48);
  return (
    <View style={[styles.tile, { width: size, height: size, borderRadius: Math.round(size * 0.3), backgroundColor: style.tint }]}>
      <Icon width={glyph} height={glyph} color={style.color} />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { alignItems: "center", justifyContent: "center" },
});
