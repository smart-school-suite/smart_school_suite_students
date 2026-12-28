import { Pressable, StyleSheet, Text, View } from "react-native";
import ActionSheet, { ScrollView, SheetManager } from "react-native-actions-sheet";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSheetScrollStyle } from "../../hooks/useSheetScrollStyle";
import { CheckFilled } from "../../assets/icons/CheckFilled";
import { TransactionIcon } from "../../components/finance/transactionParts";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { formatAmount } from "../../utils/student";
import { KINDS, longWhen } from "../../utils/transactionData";
import { t as tr } from "../../i18n/t";

/**
 * Receipt for one payment. Opened with
 * SheetManager.show("transaction-sheet", { payload: { transaction, currency, scheme } }),
 * where `scheme` ("dark" or "light") matches the page it was opened from.
 */
export default function TransactionSheet(props) {
  return (
    <ThemeScope scheme={props?.payload?.scheme === "dark" ? "dark" : "light"}>
      <TransactionSheetBody {...props} />
    </ThemeScope>
  );
}

function TransactionSheetBody(props) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const scrollStyle = useSheetScrollStyle(0);
  const t = props?.payload?.transaction;
  const currency = props?.payload?.currency ?? "FCFA";
  const close = () => SheetManager.hide(props.sheetId);

  const details = t
    ? [
        { label: tr("Paid for"), value: t.title },
        { label: tr("Type"), value: KINDS[t.kind]?.label },
        { label: tr("Method"), value: t.method },
        { label: tr("Date"), value: longWhen(t.date) },
        { label: tr("Reference"), value: t.reference, mono: true },
        { label: tr("Paid by"), value: t.payer },
      ].filter((d) => d.value)
    : [];

  return (
    <ActionSheet id={props.sheetId} gestureEnabled indicatorStyle={styles.handle} containerStyle={styles.container}>
      {t ? (
        <ScrollView style={scrollStyle} contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <View style={styles.hero}>
            <View>
              <TransactionIcon kind={t.kind} size={56} />
              <View style={styles.check}>
                <CheckFilled width={24} height={24} color={c.success} />
              </View>
            </View>
            <Text style={styles.status}>{tr("Payment received")}</Text>
            <Text style={styles.amount} accessibilityLabel={`${formatAmount(t.amount)} ${currency}`}>
              {formatAmount(t.amount)}
              <Text style={styles.currency}> {currency}</Text>
            </Text>
          </View>

          <View style={styles.details}>
            {details.map((d, i) => (
              <View key={d.label} style={[styles.detail, i < details.length - 1 && styles.divider]}>
                <Text style={styles.detailLabel}>{d.label}</Text>
                <Text style={[styles.detailValue, d.mono && styles.mono]} selectable numberOfLines={2}>
                  {d.value}
                </Text>
              </View>
            ))}
          </View>

          <Pressable
            onPress={close}
            accessibilityRole="button"
            style={({ pressed }) => [styles.button, pressed && { backgroundColor: c.pressed }]}
          >
            <Text style={styles.buttonText}>{tr("Done")}</Text>
          </Pressable>
        </ScrollView>
      ) : null}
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
    check: {
      position: "absolute",
      right: -6,
      bottom: -6,
      width: 28,
      height: 28,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: c.sheet,
    },
    status: { marginTop: 10, fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.successText },
    amount: { fontFamily: "Poppins_700Bold", fontSize: 30, lineHeight: 40, color: c.textPrimary },
    currency: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.textSecondary },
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
    detailValue: { flexShrink: 1, textAlign: "right", fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.textPrimary },
    mono: { letterSpacing: 0.4 },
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
