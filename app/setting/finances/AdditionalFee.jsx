import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import { Back } from "../../../assets/icons/Back";
import { CheckFilled } from "../../../assets/icons/CheckFilled";
import { WarningFilled } from "../../../assets/icons/WarningFilled";
import { FeeIcon, FeeStatusChip } from "../../../components/fees/feeParts";
import FilterTab from "../../../components/ui/FilterTab";
import { EmptyState } from "../../../components/ui/QueryState";
import { colorPrimitives } from "../../../constants/theme";
import { additionalFeesResponses } from "../../../mocks/additionalFees";
import { dueLabel, feeTotals, formatDay, toFeeLists } from "../../../utils/additionalFeeData";
import { formatAmount, getCurrencyLabel } from "../../../utils/student";

const c = colorPrimitives;

// Until the API is wired in, the mocks stand in for its responses.
const MOCK_FEES = toFeeLists(additionalFeesResponses);

/** Outstanding total, how much of everything billed is paid, and what is urgent. */
function Summary({ totals, currency, count }) {
  const clear = totals.outstanding <= 0;
  const share = totals.billed > 0 ? totals.settled / totals.billed : 1;
  return (
    <View style={styles.summary}>
      <View style={styles.summaryTop}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.summaryLabel}>{clear ? "Additional fees" : "Outstanding"}</Text>
          {clear ? (
            <View style={styles.clearRow}>
              <CheckFilled width={20} height={20} color={c.fern[600]} />
              <Text style={styles.clearText}>All paid</Text>
            </View>
          ) : (
            <Text style={styles.summaryAmount} accessibilityLabel={`${formatAmount(totals.outstanding)} ${currency} outstanding`}>
              {formatAmount(totals.outstanding)}
              <Text style={styles.summaryCurrency}> {currency}</Text>
            </Text>
          )}
        </View>
        {!clear ? (
          <View style={styles.summarySide}>
            <Text style={styles.sideValue}>{count}</Text>
            <Text style={styles.sideLabel}>{count === 1 ? "fee to pay" : "fees to pay"}</Text>
          </View>
        ) : null}
      </View>

      {totals.billed > 0 ? (
        <View style={{ gap: 6 }}>
          <View
            style={styles.track}
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel="Share of additional fees paid"
            accessibilityValue={{ min: 0, max: 100, now: Math.round(share * 100) }}
          >
            <View style={[styles.fill, { width: `${Math.round(share * 100)}%` }]} />
          </View>
          <Text style={styles.summaryCaption}>
            {formatAmount(totals.settled)} of {formatAmount(totals.billed)} {currency} paid
          </Text>
        </View>
      ) : null}

      {totals.overdue ? (
        <View style={styles.alert}>
          <WarningFilled width={16} height={16} color={c.danger[700]} />
          <Text style={styles.alertText}>
            {totals.overdue === 1 ? "1 fee is" : `${totals.overdue} fees are`} overdue ·{" "}
            {formatAmount(totals.overdueAmount)} {currency}
          </Text>
        </View>
      ) : totals.next ? (
        <Text style={styles.nextText}>
          Next: {totals.next.title} · {dueLabel(totals.next).toLowerCase()}
        </Text>
      ) : null}
    </View>
  );
}

function FeeCard({ fee, currency, onPress, index }) {
  return (
    <Animated.View entering={FadeInDown.duration(260).delay(Math.min(index, 8) * 40)}>
      <Pressable
        onPress={onPress}
        accessibilityRole={Platform.OS === "web" ? undefined : "button"}
        accessibilityLabel={`${fee.title}, ${formatAmount(fee.amount)} ${currency}, ${dueLabel(fee)}`}
        accessibilityHint="Shows the fee details"
        style={({ pressed }) => [
          styles.card,
          fee.state === "overdue" && styles.cardOverdue,
          pressed && styles.cardPressed,
        ]}
      >
        <FeeIcon fee={fee} />
        <View style={styles.cardBody}>
          <View style={styles.cardTop}>
            <Text style={styles.cardTitle} numberOfLines={2}>
              {fee.title}
            </Text>
            <Text style={[styles.cardAmount, fee.paid && styles.cardAmountPaid]}>
              {formatAmount(fee.amount)}
              <Text style={styles.cardCurrency}> {currency}</Text>
            </Text>
          </View>
          {fee.reason ? (
            <Text style={styles.cardReason} numberOfLines={2}>
              {fee.reason}
            </Text>
          ) : null}
          <View style={styles.cardBottom}>
            <FeeStatusChip fee={fee} />
            {fee.paid && fee.updatedAt ? (
              <Text style={styles.cardDate}>{formatDay(fee.updatedAt, true)}</Text>
            ) : fee.dueDate && fee.state !== "soon" && fee.state !== "open" ? (
              <Text style={styles.cardDate}>Was due {formatDay(fee.dueDate)}</Text>
            ) : fee.dueDate && fee.state === "soon" ? (
              <Text style={styles.cardDate}>{formatDay(fee.dueDate, true)}</Text>
            ) : null}
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

export default function AdditionalFeeScreen({ fees = MOCK_FEES }) {
  const router = useRouter();
  const user = useSelector((state) => state.auth.user);
  const currency = getCurrencyLabel(user);
  const [tab, setTab] = useState("toPay");
  const totals = useMemo(() => feeTotals(fees), [fees]);
  const list = tab === "paid" ? fees.paid : fees.toPay;

  const open = (fee) => SheetManager.show("additional-fee-sheet", { payload: { fee, currency } });

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/setting"))}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={6}
          style={({ pressed }) => [styles.backBtn, pressed && { backgroundColor: c.primary[50] }]}
        >
          <Back width={24} height={24} color={c.light.colorTextPrimary} />
        </Pressable>

        <View style={styles.header}>
          <Text style={styles.title} accessibilityRole="header">
            Additional fees
          </Text>
          <Text style={styles.subtitle}>Charges billed on top of your tuition</Text>
        </View>

        <Summary totals={totals} currency={currency} count={fees.toPay.length} />

        <View style={styles.tabs} accessibilityRole="tablist">
          <FilterTab label="To pay" count={fees.toPay.length} selected={tab === "toPay"} onPress={() => setTab("toPay")} />
          <FilterTab label="Paid" count={fees.paid.length} selected={tab === "paid"} onPress={() => setTab("paid")} />
        </View>

        {list.length ? (
          <View style={styles.list} key={tab}>
            {list.map((fee, i) => (
              <FeeCard key={fee.id} fee={fee} currency={currency} index={i} onPress={() => open(fee)} />
            ))}
          </View>
        ) : tab === "toPay" ? (
          <EmptyState mascot="happy" title="Nothing to pay" message="You have no unpaid additional fees." />
        ) : (
          <EmptyState mascot="sad" title="No paid fees yet" message="Fees you pay will be listed here." />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.light.colorSurface },
  scroll: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 40, gap: 16 },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", marginLeft: -8 },
  header: { gap: 2, marginTop: -6 },
  title: { fontFamily: "Poppins_700Bold", fontSize: 28, lineHeight: 38, color: c.light.colorTextPrimary },
  subtitle: { fontFamily: "Poppins_500Medium", fontSize: 14, color: c.light.colorTextSecondary },

  summary: {
    gap: 14,
    padding: 16,
    borderRadius: 20,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: c.light.colorBorder,
  },
  summaryTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  summaryLabel: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.light.colorTextSecondary },
  summaryAmount: { fontFamily: "Poppins_700Bold", fontSize: 28, lineHeight: 38, color: c.light.colorTextPrimary },
  summaryCurrency: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.light.colorTextSecondary },
  summarySide: {
    alignItems: "center",
    minWidth: 64,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 14,
    backgroundColor: c.light.colorSurface,
  },
  sideValue: { fontFamily: "Poppins_700Bold", fontSize: 18, lineHeight: 24, color: c.light.colorTextPrimary },
  sideLabel: { fontFamily: "Poppins_500Medium", fontSize: 11, color: c.light.colorTextMuted },
  clearRow: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 4 },
  clearText: { fontFamily: "Poppins_700Bold", fontSize: 20, color: c.fern[700] },
  track: { height: 4, borderRadius: 2, backgroundColor: c.fern[100], overflow: "hidden" },
  fill: { height: "100%", borderRadius: 2, backgroundColor: c.fern[500] },
  summaryCaption: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.light.colorTextSecondary },
  alert: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: c.danger[50],
  },
  alertText: { flexShrink: 1, fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.danger[700] },
  nextText: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.light.colorTextSecondary },

  tabs: { flexDirection: "row", gap: 8 },
  list: { gap: 12 },
  card: {
    flexDirection: "row",
    gap: 12,
    padding: 14,
    borderRadius: 20,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: c.light.colorBorder,
  },
  cardOverdue: { borderColor: c.danger[200] },
  cardPressed: { backgroundColor: c.primary[50], borderColor: c.primary[200] },
  cardBody: { flex: 1, minWidth: 0, gap: 6 },
  cardTop: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 10 },
  cardTitle: { flex: 1, fontFamily: "Poppins_600SemiBold", fontSize: 15, lineHeight: 21, color: c.light.colorTextPrimary },
  cardAmount: { flexShrink: 0, fontFamily: "Poppins_700Bold", fontSize: 15, lineHeight: 21, color: c.light.colorTextPrimary },
  cardAmountPaid: { color: c.light.colorTextSecondary },
  cardCurrency: { fontFamily: "Poppins_500Medium", fontSize: 11, color: c.light.colorTextMuted },
  cardReason: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 19, color: c.light.colorTextSecondary },
  cardBottom: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, marginTop: 2 },
  cardDate: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.light.colorTextMuted },
});
