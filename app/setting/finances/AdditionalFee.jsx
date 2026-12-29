import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import { Back } from "../../../assets/icons/Back";
import { CheckFilled } from "../../../assets/icons/CheckFilled";
import { WarningFilled } from "../../../assets/icons/WarningFilled";
import { FeeIcon, feeTone } from "../../../components/fees/feeParts";
import FilterTab from "../../../components/ui/FilterTab";
import FinanceSkeleton from "../../../components/finance/FinanceSkeleton";
import { EmptyState, QueryError } from "../../../components/ui/QueryState";
import { useStudentAdditionalFees } from "../../../hooks/api/finance/useStudentFinance";
import { ThemeScope, useColors, useThemedStyles } from "../../../theme/ThemeScope";
import { useStatusBarFor } from "../../../theme/useStatusBarFor";
import { dueLabel, feeSections, feeTotals, formatDay, toFeeLists } from "../../../utils/additionalFeeData";
import { formatAmount, getCurrencyLabel } from "../../../utils/student";
import { t, tn } from "../../../i18n/t";
import { useOpenFromLink } from "../../../hooks/useOpenFromLink";

/** What is left to pay, how much of everything billed is paid, and what is urgent. */
function Summary({ totals, currency, count }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const clear = totals.outstanding <= 0;
  const share = totals.billed > 0 ? totals.settled / totals.billed : 1;
  return (
    <View style={styles.summary}>
      <View style={{ gap: 2 }}>
        <Text style={styles.summaryLabel}>{clear ? t("Additional fees") : t("Left to pay")}</Text>
        {clear ? (
          <View style={styles.clearRow}>
            <CheckFilled width={24} height={24} color={c.success} />
            <Text style={styles.clearText}>{t("All paid")}</Text>
          </View>
        ) : (
          <Text style={styles.summaryAmount} accessibilityLabel={t("{0} {1} left to pay", [formatAmount(totals.outstanding), currency])}>
            {formatAmount(totals.outstanding)}
            <Text style={styles.summaryCurrency}> {currency}</Text>
          </Text>
        )}
        <Text style={styles.summaryMeta}>
          {clear
            ? t("You have nothing left to pay.")
            : tn(count, "{0} fee to pay{1}", "{0} fees to pay{1}", [totals.next ? t(" · next {0}", [dueLabel(totals.next).toLowerCase()]) : ""])}
        </Text>
      </View>

      {totals.billed > 0 ? (
        <View style={{ gap: 8 }}>
          <View
            style={styles.track}
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel={t("Share of additional fees paid")}
            accessibilityValue={{ min: 0, max: 100, now: Math.round(share * 100) }}
          >
            <View style={[styles.fill, { width: `${Math.round(share * 100)}%` }]} />
          </View>
          <View style={styles.legend}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: c.success }]} />
              <View>
                <Text style={styles.legendLabel}>{t("Paid")}</Text>
                <Text style={styles.legendValue}>{formatAmount(totals.settled)}</Text>
              </View>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: c.successTrack }]} />
              <View>
                <Text style={styles.legendLabel}>{t("Billed in total")}</Text>
                <Text style={styles.legendValue}>{formatAmount(totals.billed)}</Text>
              </View>
            </View>
          </View>
        </View>
      ) : null}

      {totals.overdue ? (
        <View style={styles.alert}>
          <WarningFilled width={16} height={16} color={c.dangerStrong} />
          <Text style={styles.alertText}>
            {tn(totals.overdue, "{0} fee is overdue · {1} {2}", "{0} fees are overdue · {1} {2}", [formatAmount(totals.overdueAmount), currency])}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

function FeeRow({ fee, currency, last, onPress }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const tone = feeTone(fee.state, c);
  const status = fee.paid ? (fee.updatedAt ? t("Paid {0}", [formatDay(fee.updatedAt)]) : t("Paid")) : dueLabel(fee);
  const urgent = fee.state === "overdue" || fee.state === "soon";
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={Platform.OS === "web" ? undefined : "button"}
      accessibilityLabel={`${fee.title}, ${formatAmount(fee.amount)} ${currency}, ${status}`}
      accessibilityHint={t("Shows the fee details")}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <FeeIcon fee={fee} size={40} />
      <View style={[styles.rowBody, !last && styles.divider]}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.rowTitle} numberOfLines={1}>
            {fee.title}
          </Text>
          {fee.reason ? (
            <Text style={styles.rowMeta} numberOfLines={1}>
              {fee.reason}
            </Text>
          ) : null}
        </View>
        <View style={styles.rowEnd}>
          <Text style={[styles.rowAmount, fee.paid && styles.rowAmountPaid]}>
            {formatAmount(fee.amount)}
            <Text style={styles.rowCurrency}> {currency}</Text>
          </Text>
          <Text style={[styles.rowStatus, (urgent || fee.paid) && { color: tone.fg }]} numberOfLines={1}>
            {status}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

export default function AdditionalFeeScreen(props) {
  return (
    <ThemeScope>
      <AdditionalFeeContent {...props} />
    </ThemeScope>
  );
}

function AdditionalFeeContent() {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  useStatusBarFor(c);
  const router = useRouter();
  const user = useSelector((state) => state.auth.user);
  const currency = getCurrencyLabel(user);
  const { data, isLoading, isError, error, refetch, isRefetching } = useStudentAdditionalFees(user?.id);
  const fees = useMemo(() => toFeeLists(data), [data]);
  const [tab, setTab] = useState("toPay");
  const totals = useMemo(() => feeTotals(fees), [fees]);
  const sections = useMemo(() => feeSections(tab === "paid" ? fees.paid : fees.toPay, tab), [fees, tab]);

  const open = (fee) => SheetManager.show("additional-fee-sheet", { payload: { fee, currency, scheme: c.scheme } });
  // A notification about one fee opens it (?feeId=), on the tab it is in.
  const allFees = useMemo(() => [...fees.toPay, ...fees.paid], [fees]);
  useOpenFromLink("feeId", allFees, (fee) => {
    setTab(fee.paid ? "paid" : "toPay");
    open(fee);
  });
  const goBack = () => (router.canGoBack() ? router.back() : router.replace("/setting"));

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={c.textSecondary} colors={[c.primary]} />
        }
      >
        <View style={styles.header}>
          <Pressable onPress={goBack} hitSlop={12} accessibilityRole="button" accessibilityLabel={t("Go back")} style={styles.back}>
            <Back width={22} height={22} color={c.textPrimary} />
          </Pressable>
          <Text style={styles.title} accessibilityRole="header">{t("Additional fees")}</Text>
        </View>

        {isLoading || !user?.id ? (
          <FinanceSkeleton tabs={2} />
        ) : isError ? (
          <QueryError error={error} onRetry={refetch} />
        ) : (
          <>
            <Summary totals={totals} currency={currency} count={fees.toPay.length} />

            <View style={styles.tabs} accessibilityRole="tablist">
              <FilterTab label={t("To pay")} count={fees.toPay.length} selected={tab === "toPay"} onPress={() => setTab("toPay")} />
              <FilterTab label={t("Paid")} count={fees.paid.length} selected={tab === "paid"} onPress={() => setTab("paid")} />
            </View>

            {sections.length ? (
              <View style={{ gap: 20 }} key={tab}>
                {sections.map((section, g) => (
                  <Animated.View key={section.key} entering={FadeInDown.duration(260).delay(Math.min(g, 6) * 50)} style={{ gap: 8 }}>
                    <View style={styles.groupRow}>
                      <Text style={[styles.groupTitle, section.key === "overdue" && { color: c.dangerStrong }]}>{section.title}</Text>
                      <Text style={styles.groupTotal}>
                        {formatAmount(section.total)} {currency}
                      </Text>
                    </View>
                    <View style={[styles.card, section.key === "overdue" && styles.cardOverdue]}>
                      {section.items.map((fee, i) => (
                        <FeeRow
                          key={fee.id}
                          fee={fee}
                          currency={currency}
                          last={i === section.items.length - 1}
                          onPress={() => open(fee)}
                        />
                      ))}
                    </View>
                  </Animated.View>
                ))}
              </View>
            ) : tab === "toPay" ? (
              <EmptyState mascot="happy" title={t("Nothing to pay")} message={t("You have no unpaid additional fees.")} />
            ) : (
              <EmptyState mascot="sad" title={t("No paid fees yet")} message={t("Fees you pay will be listed here.")} />
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (c) => {
  const muted = c.scheme === "dark" ? c.textSecondary : c.textMuted;
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.page },
    scroll: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 40, gap: 20 },
    // Same header as Settings: the title is centred on the screen and the back
    // button sits on top of the row at the left edge.
    header: { minHeight: 44, justifyContent: "center" },
    back: { position: "absolute", left: 0, zIndex: 1, padding: 4, marginLeft: -4 },
    title: { fontFamily: "Poppins_700Bold", fontSize: 20, lineHeight: 28, color: c.textPrimary, textAlign: "center" },

    summary: {
      gap: 16,
      padding: 18,
      borderRadius: 20,
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
    },
    summaryLabel: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.textSecondary },
    summaryAmount: { fontFamily: "Poppins_700Bold", fontSize: 30, lineHeight: 40, color: c.textPrimary },
    summaryCurrency: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.textSecondary },
    summaryMeta: { fontFamily: "Poppins_400Regular", fontSize: 13, color: c.textSecondary },
    clearRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 4 },
    clearText: { fontFamily: "Poppins_700Bold", fontSize: 24, lineHeight: 32, color: c.successText },
    track: { height: 8, borderRadius: 4, backgroundColor: c.successTrack, overflow: "hidden" },
    fill: { height: "100%", borderRadius: 4, backgroundColor: c.success },
    legend: { flexDirection: "row", flexWrap: "wrap", columnGap: 24, rowGap: 8, marginTop: 4 },
    legendItem: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
    legendDot: { width: 8, height: 8, borderRadius: 4, marginTop: 6 },
    legendLabel: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 18, color: c.textSecondary },
    legendValue: { fontFamily: "Poppins_600SemiBold", fontSize: 13, lineHeight: 18, color: c.textPrimary },
    alert: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderRadius: 12,
      backgroundColor: c.dangerSoft,
    },
    alertText: { flexShrink: 1, fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.dangerStrong },

    tabs: { flexDirection: "row", gap: 8 },

    groupRow: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", paddingHorizontal: 4 },
    groupTitle: {
      fontFamily: "Poppins_500Medium",
      fontSize: 12,
      letterSpacing: 0.8,
      textTransform: "uppercase",
      color: c.textSecondary,
    },
    groupTotal: { fontFamily: "Poppins_500Medium", fontSize: 12, color: muted },
    card: {
      backgroundColor: c.card,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: c.border,
      overflow: "hidden",
    },
    cardOverdue: { borderColor: c.dangerBorder },
    row: { flexDirection: "row", alignItems: "center", gap: 12, paddingLeft: 14 },
    rowPressed: { backgroundColor: c.pressed },
    rowBody: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10, minHeight: 68, paddingVertical: 10, paddingRight: 16 },
    divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
    rowTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 14, lineHeight: 20, color: c.textPrimary },
    rowMeta: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 18, color: c.textSecondary },
    rowEnd: { alignItems: "flex-end", flexShrink: 0, maxWidth: "45%" },
    rowAmount: { fontFamily: "Poppins_700Bold", fontSize: 14, lineHeight: 20, color: c.textPrimary },
    rowAmountPaid: { color: c.textSecondary },
    rowCurrency: { fontFamily: "Poppins_500Medium", fontSize: 11, color: muted },
    rowStatus: { fontFamily: "Poppins_500Medium", fontSize: 12, lineHeight: 18, color: c.textSecondary },
  });
};
