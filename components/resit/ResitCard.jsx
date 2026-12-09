import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { Repeat } from "../../assets/icons/Repeat";
import { Star } from "../../assets/icons/Star";
import { colorPrimitives } from "../../constants/theme";
import { formatAmount } from "../../utils/student";
import { CourseCode } from "../course/courseParts";
import { PaymentPill, ResultPill, attemptLabel } from "./resitParts";

const c = colorPrimitives;

/** One resit: course, exam it comes from, attempt, and what is left to pay. */
export default function ResitCard({ resit, currency, onPress }) {
  const owing = resit.balance > 0;
  const meta = [resit.examName, resit.level].filter(Boolean).join(" · ");
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={Platform.OS === "web" ? undefined : "button"}
      accessibilityLabel={`${resit.title}, ${resit.code}, ${owing ? `${formatAmount(resit.balance)} ${currency} to pay` : "paid"}`}
      accessibilityHint="Shows the resit details"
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

      <View style={styles.divider} />

      <View style={styles.footer}>
        <View style={styles.facts}>
          <View style={styles.fact}>
            <Repeat width={16} height={16} color={c.light.colorTextSecondary} />
            <Text style={styles.factText}>{attemptLabel(resit.attempts)}</Text>
          </View>
          <View style={styles.fact}>
            <Star width={15} height={15} color={c.light.colorTextSecondary} />
            <Text style={styles.factText}>
              {resit.credit} {resit.credit === 1 ? "credit" : "credits"}
            </Text>
          </View>
          <ResultPill grade={resit.grade} gradeStatus={resit.gradeStatus} />
        </View>
        <View style={styles.amount}>
          <Text style={[styles.amountValue, !owing && styles.amountSettled]}>
            {formatAmount(owing ? resit.balance : resit.fee)}
            <Text style={styles.currency}> {currency}</Text>
          </Text>
          <Text style={styles.amountLabel}>{owing ? "to pay" : "paid"}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 12,
    padding: 16,
    borderRadius: 20,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: c.light.colorBorder,
  },
  cardPressed: { backgroundColor: c.primary[50], borderColor: c.primary[200] },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  body: { gap: 2 },
  title: { fontFamily: "Poppins_700Bold", fontSize: 17, lineHeight: 24, color: c.light.colorTextPrimary },
  meta: { fontFamily: "Poppins_400Regular", fontSize: 13, color: c.light.colorTextSecondary },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: c.light.colorBorder },
  footer: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 12 },
  facts: { flexShrink: 1, gap: 6 },
  fact: { flexDirection: "row", alignItems: "center", gap: 6 },
  factText: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.light.colorTextSecondary },
  amount: { alignItems: "flex-end" },
  amountValue: { fontFamily: "Poppins_700Bold", fontSize: 20, color: c.light.colorTextPrimary },
  amountSettled: { color: c.light.colorTextMuted },
  currency: { fontFamily: "Poppins_600SemiBold", fontSize: 12, color: c.light.colorTextSecondary },
  amountLabel: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.light.colorTextMuted },
});
