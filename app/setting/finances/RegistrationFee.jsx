import { useRouter } from "expo-router";
import { useMemo } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import { Back } from "../../../assets/icons/Back";
import { CheckFilled } from "../../../assets/icons/CheckFilled";
import { InfoLine } from "../../../assets/icons/InfoLine";
import { UserPlusFilled } from "../../../assets/icons/UserPlusFilled";
import FinanceSkeleton from "../../../components/finance/FinanceSkeleton";
import { EmptyState, QueryError } from "../../../components/ui/QueryState";
import { useStudentRegistrationFees } from "../../../hooks/api/finance/useStudentFinance";
import { ThemeScope, useColors, useThemedStyles } from "../../../theme/ThemeScope";
import { useStatusBarFor } from "../../../theme/useStatusBarFor";
import { formatDay } from "../../../utils/additionalFeeData";
import { registrationTotals, toRegistrationFees } from "../../../utils/registrationFeeData";
import { formatAmount, getCurrencyLabel } from "../../../utils/student";
import { t, tn } from "../../../i18n/t";

/** Label and colours per state: fern once paid, red while unpaid, neutral when written off. */
const stateTone = (state, c) =>
  ({
    paid: { label: t("Paid"), fg: c.successText, bg: c.successSoft },
    unpaid: { label: t("Unpaid"), fg: c.dangerStrong, bg: c.dangerSoft },
    writtenOff: { label: t("Written off"), fg: c.textSecondary, bg: c.chip },
  })[state] ?? { label: t("Unpaid"), fg: c.dangerStrong, bg: c.dangerSoft };

/** What is left to pay, or that everything is paid. */
function Summary({ totals, currency, count }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const clear = totals.outstanding <= 0;
  return (
    <View style={styles.summary}>
      <Text style={styles.summaryLabel}>{clear ? t("Registration fees") : t("Left to pay")}</Text>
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
          ? tn(count, "{1} {2} paid across {0} level", "{1} {2} paid across {0} levels", [formatAmount(totals.paid), currency])
          : tn(totals.toPay, "{0} fee to pay · {1} of {2} paid", "{0} fees to pay · {1} of {2} paid", [totals.settled, count])}
      </Text>
    </View>
  );
}

function FeeRow({ fee, currency, last }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const tone = stateTone(fee.state, c);
  const meta = [fee.specialty, fee.billedAt ? t("Billed {0}", [formatDay(fee.billedAt, true)]) : null].filter(Boolean).join(" · ");
  const partPaid = fee.state === "unpaid" && fee.amountPaid > 0;
  const status =
    fee.state === "paid" && fee.paidAt
      ? t("Paid {0}", [formatDay(fee.paidAt, true)])
      : partPaid
        ? t("{0} left", [formatAmount(fee.amount - fee.amountPaid)])
        : tone.label;
  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={t("{0} registration fee, {1} {2}, {3}", [fee.title, formatAmount(fee.amount), currency, status])}
    >
      <View style={[styles.icon, { backgroundColor: fee.state === "paid" ? c.successSoft : c.primarySoft }]}>
        <UserPlusFilled width={20} height={20} color={fee.state === "paid" ? c.successText : c.primaryText} />
      </View>
      <View style={[styles.rowBody, !last && styles.divider]}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.rowTitle} numberOfLines={1}>
            {fee.title}
          </Text>
          {meta ? (
            <Text style={styles.rowMeta} numberOfLines={2}>
              {meta}
            </Text>
          ) : null}
        </View>
        <View style={styles.rowEnd}>
          <Text style={[styles.rowAmount, fee.state !== "unpaid" && styles.rowAmountSettled]}>
            {formatAmount(fee.amount)}
            <Text style={styles.rowCurrency}> {currency}</Text>
          </Text>
          <View style={[styles.chip, { backgroundColor: tone.bg }]}>
            <Text style={[styles.chipText, { color: tone.fg }]} numberOfLines={1}>
              {status}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

export default function RegistrationFeeScreen(props) {
  return (
    <ThemeScope>
      <RegistrationFeeContent {...props} />
    </ThemeScope>
  );
}

function RegistrationFeeContent() {
  const router = useRouter();
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  useStatusBarFor(c);
  const user = useSelector((state) => state.auth.user);
  const currency = getCurrencyLabel(user);
  const { data, isLoading, isError, error, refetch, isRefetching } = useStudentRegistrationFees(user?.id);
  const fees = useMemo(() => toRegistrationFees(data), [data]);
  const totals = useMemo(() => registrationTotals(fees), [fees]);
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
          <Text style={styles.title} accessibilityRole="header">{t("Registration fees")}</Text>
        </View>

        {isLoading || !user?.id ? (
          <FinanceSkeleton rows={2} summaryHeight={130} />
        ) : isError ? (
          <QueryError error={error} onRetry={refetch} />
        ) : fees.length ? (
          <>
            <Summary totals={totals} currency={currency} count={fees.length} />

            <View style={{ gap: 8 }}>
              <Text style={styles.sectionTitle}>{t("By level")}</Text>
              <View style={styles.card}>
                {fees.map((fee, i) => (
                  <FeeRow key={fee.id} fee={fee} currency={currency} last={i === fees.length - 1} />
                ))}
              </View>
            </View>

            <View style={styles.note}>
              <InfoLine width={18} height={18} color={c.accentIcon} />
              <Text style={styles.noteText}>
                {totals.outstanding > 0
                  ? t("Pay at your school's finance office. A fee shows as paid here once the payment is recorded.")
                  : t("Your school bills a registration fee each time you move up a level. Receipts are under Transactions.")}
              </Text>
            </View>
          </>
        ) : (
          <EmptyState mascot="sad" title={t("No registration fees")} message={t("Registration fees your school bills will show here.")} />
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
    // Same header as the other finance pages: the title is centred and the
    // back button sits on top of the row at the left edge.
    header: { minHeight: 44, justifyContent: "center" },
    back: { position: "absolute", left: 0, zIndex: 1, padding: 4, marginLeft: -4 },
    title: { fontFamily: "Poppins_700Bold", fontSize: 20, lineHeight: 28, color: c.textPrimary, textAlign: "center" },

    summary: { gap: 2, padding: 18, borderRadius: 20, backgroundColor: c.card, borderWidth: 1, borderColor: c.border },
    summaryLabel: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.textSecondary },
    summaryAmount: { fontFamily: "Poppins_700Bold", fontSize: 30, lineHeight: 40, color: c.textPrimary },
    summaryCurrency: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.textSecondary },
    summaryMeta: { fontFamily: "Poppins_400Regular", fontSize: 13, color: c.textSecondary },
    clearRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 4 },
    clearText: { fontFamily: "Poppins_700Bold", fontSize: 24, lineHeight: 32, color: c.successText },

    sectionTitle: {
      paddingHorizontal: 4,
      fontFamily: "Poppins_500Medium",
      fontSize: 12,
      letterSpacing: 0.8,
      textTransform: "uppercase",
      color: c.textSecondary,
    },
    card: { backgroundColor: c.card, borderRadius: 20, borderWidth: 1, borderColor: c.border, overflow: "hidden" },
    row: { flexDirection: "row", alignItems: "center", gap: 12, paddingLeft: 14 },
    icon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
    rowBody: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10, minHeight: 72, paddingVertical: 12, paddingRight: 16 },
    divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
    rowTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 14, lineHeight: 20, color: c.textPrimary },
    rowMeta: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 18, color: c.textSecondary },
    rowEnd: { alignItems: "flex-end", gap: 4, flexShrink: 0, maxWidth: "48%" },
    rowAmount: { fontFamily: "Poppins_700Bold", fontSize: 14, lineHeight: 20, color: c.textPrimary },
    rowAmountSettled: { color: c.textSecondary },
    rowCurrency: { fontFamily: "Poppins_500Medium", fontSize: 11, color: muted },
    chip: { paddingVertical: 2, paddingHorizontal: 8, borderRadius: 999 },
    chipText: { fontFamily: "Poppins_600SemiBold", fontSize: 11 },

    note: { flexDirection: "row", gap: 10, padding: 14, borderRadius: 16, backgroundColor: c.primarySoft },
    noteText: { flex: 1, fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 20, color: c.noteText },
  });
};
