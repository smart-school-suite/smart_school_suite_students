import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { Chevron } from "../../assets/icons/Chevron";
import { Repeat } from "../../assets/icons/Repeat";
import { Star } from "../../assets/icons/Star";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { formatAmount } from "../../utils/student";
import { CourseCode } from "../course/courseParts";
import { PaymentPill, ResultPill, attemptLabel, paymentTone } from "./resitParts";
import { t, tn } from "../../i18n/t";

/**
 * One resit: the course, the exam it comes from, how much of the fee is paid
 * (amount left and a progress bar), then the attempt, credits and result.
 */
export default function ResitCard({ resit, currency, onPress }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const owing = resit.balance > 0;
  const tone = paymentTone(resit.status, c);
  const share = resit.fee > 0 ? Math.min(Math.max(resit.paid / resit.fee, 0), 1) : owing ? 0 : 1;
  const meta = [resit.examName, resit.isCarryOver ? "Carry-over" : resit.level].filter(Boolean).join(" · ");
  const muted = c.scheme === "dark" ? c.textSecondary : c.textMuted;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={Platform.OS === "web" ? undefined : "button"}
      accessibilityLabel={`${resit.title}, ${resit.code}, ${
        owing ? t("{0} {1} left to pay", [formatAmount(resit.balance), currency]) : t("fee paid")
      }, ${attemptLabel(resit.attempts)}`}
      accessibilityHint={t("Shows the resit details")}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.topRow}>
        <CourseCode code={resit.code} />
        <PaymentPill status={resit.status} />
      </View>

      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>
          {resit.title}
        </Text>
        {meta ? (
          <Text style={styles.meta} numberOfLines={1}>
            {meta}
          </Text>
        ) : null}
      </View>

      <View style={styles.fee}>
        <View style={styles.feeRow}>
          <View style={{ flexShrink: 1 }}>
            <Text style={[styles.amount, !owing && styles.amountSettled]}>
              {formatAmount(owing ? resit.balance : resit.fee)}
              <Text style={styles.currency}> {currency}</Text>
            </Text>
            <Text style={styles.amountLabel}>{owing ? t("left to pay") : t("resit fee paid")}</Text>
          </View>
          <Text style={styles.paidOf}>
            {owing ? t("{0} of {1} paid", [formatAmount(resit.paid), formatAmount(resit.fee)]) : t("Nothing left")}
          </Text>
        </View>
        <View
          style={styles.track}
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={t("Resit fee paid")}
          accessibilityValue={{ min: 0, max: 100, now: Math.round(share * 100) }}
        >
          <View style={[styles.bar, { width: `${share * 100}%`, backgroundColor: tone.bar }]} />
        </View>
      </View>

      <View style={styles.footer}>
        <View style={styles.facts}>
          <View style={styles.fact}>
            <Repeat width={15} height={15} color={muted} />
            <Text style={styles.factText}>{attemptLabel(resit.attempts)}</Text>
          </View>
          <View style={styles.fact}>
            <Star width={14} height={14} color={muted} />
            <Text style={styles.factText}>
              {tn(resit.credit, "{0} credit", "{0} credits")}
            </Text>
          </View>
          <ResultPill grade={resit.grade} gradeStatus={resit.gradeStatus} />
        </View>
        <Chevron width={18} height={18} color={muted} style={{ transform: [{ rotate: "180deg" }] }} />
      </View>
    </Pressable>
  );
}

const makeStyles = (c) => {
  const muted = c.scheme === "dark" ? c.textSecondary : c.textMuted;
  return StyleSheet.create({
    card: {
      gap: 14,
      padding: 16,
      borderRadius: 20,
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
    },
    cardPressed: { backgroundColor: c.pressed, borderColor: c.primaryBorder },
    topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
    body: { gap: 2 },
    title: { fontFamily: "Poppins_700Bold", fontSize: 17, lineHeight: 24, color: c.textPrimary },
    meta: { fontFamily: "Poppins_400Regular", fontSize: 13, color: c.textSecondary },
    fee: { gap: 10, padding: 14, borderRadius: 16, backgroundColor: c.cardMuted },
    feeRow: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 12 },
    amount: { fontFamily: "Poppins_700Bold", fontSize: 20, lineHeight: 28, color: c.textPrimary },
    amountSettled: { color: c.textSecondary },
    currency: { fontFamily: "Poppins_600SemiBold", fontSize: 12, color: c.textSecondary },
    amountLabel: { fontFamily: "Poppins_500Medium", fontSize: 12, color: muted },
    paidOf: { fontFamily: "Poppins_500Medium", fontSize: 12, color: muted, textAlign: "right", paddingBottom: 2 },
    track: { height: 6, borderRadius: 999, backgroundColor: c.chip, overflow: "hidden" },
    bar: { height: "100%", borderRadius: 999 },
    footer: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
    facts: { flex: 1, flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 14, rowGap: 6 },
    fact: { flexDirection: "row", alignItems: "center", gap: 6 },
    factText: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.textSecondary },
  });
};
