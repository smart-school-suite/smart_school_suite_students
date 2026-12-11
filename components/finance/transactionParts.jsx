import { StyleSheet, View } from "react-native";
import { AdditionalFeeFilled } from "../../assets/icons/AdditionalFeeFilled";
import { TuitionFeeFilled } from "../../assets/icons/TuitionFeeFilled";
import { UserPlusFilled } from "../../assets/icons/UserPlusFilled";
import { colorPrimitives as c } from "../../constants/theme";

/** One colour and icon per kind of payment, shared by the list, bar and receipt. */
export const KIND_STYLE = {
  tuition: { icon: TuitionFeeFilled, tint: c.primary[50], color: c.primary[600], bar: c.light.colorPrimary },
  registration: { icon: UserPlusFilled, tint: c.fern[50], color: c.fern[600], bar: c.fern[500] },
  additional: { icon: AdditionalFeeFilled, tint: c.info[50], color: c.info[500], bar: c.info[300] },
};

export function TransactionIcon({ kind, size = 40 }) {
  const style = KIND_STYLE[kind] ?? KIND_STYLE.additional;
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
