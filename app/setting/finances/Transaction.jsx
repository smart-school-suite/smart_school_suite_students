import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import { Back } from "../../../assets/icons/Back";
import { TransactionIcon, kindStyle } from "../../../components/finance/transactionParts";
import FilterTab from "../../../components/ui/FilterTab";
import FinanceSkeleton from "../../../components/finance/FinanceSkeleton";
import { EmptyState, QueryError } from "../../../components/ui/QueryState";
import { useStudentTransactions } from "../../../hooks/api/finance/useStudentFinance";
import { ThemeScope, useColors, useThemedStyles } from "../../../theme/ThemeScope";
import { useStatusBarFor } from "../../../theme/useStatusBarFor";
import {
  KINDS,
  groupByMonth,
  relativeDay,
  shortWhen,
  toTransactions,
  transactionTotals,
} from "../../../utils/transactionData";
import { formatAmount, getCurrencyLabel } from "../../../utils/student";
import { t as tr, tn } from "../../../i18n/t";
import { useOpenFromLink } from "../../../hooks/useOpenFromLink";

const FILTERS = [{ key: "all", get label() {
    return tr("All");
  } }, ...Object.entries(KINDS).map(([key, k]) => ({ key, get label() { return k.label; } }))];

/** Everything paid so far, and how it splits between tuition, registration and other fees. */
function Summary({ totals, currency }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const parts = Object.keys(KINDS).filter((k) => totals.byKind[k] > 0);
  const last = relativeDay(totals.last);
  return (
    <View style={styles.summary}>
      <View style={{ gap: 2 }}>
        <Text style={styles.summaryLabel}>{tr("Total paid")}</Text>
        <Text style={styles.summaryAmount} accessibilityLabel={tr("{0} {1} paid in total", [formatAmount(totals.total), currency])}>
          {formatAmount(totals.total)}
          <Text style={styles.summaryCurrency}> {currency}</Text>
        </Text>
        <Text style={styles.summaryMeta}>
          {tn(totals.count, "{0} payment", "{0} payments")}
          {last ? tr(" · last {0}", [last]) : ""}
        </Text>
      </View>

      {totals.total > 0 ? (
        <View style={{ gap: 12 }}>
          <View style={styles.bar} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {parts.map((k) => (
              <View key={k} style={{ flex: totals.byKind[k], backgroundColor: kindStyle(k, c).bar }} />
            ))}
          </View>
          <View style={styles.legend}>
            {parts.map((k) => (
              <View key={k} style={styles.legendItem} accessible accessibilityLabel={`${KINDS[k].label}: ${formatAmount(totals.byKind[k])} ${currency}`}>
                <View style={[styles.legendDot, { backgroundColor: kindStyle(k, c).bar }]} />
                <View>
                  <Text style={styles.legendLabel}>{KINDS[k].label}</Text>
                  <Text style={styles.legendValue}>{formatAmount(totals.byKind[k])}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}

function TransactionRow({ item, currency, last, onPress }) {
  const styles = useThemedStyles(makeStyles);
  const meta = [item.method, shortWhen(item.date)].filter(Boolean).join(" · ");
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={Platform.OS === "web" ? undefined : "button"}
      accessibilityLabel={`${item.title}, ${formatAmount(item.amount)} ${currency}${meta ? `, ${meta}` : ""}`}
      accessibilityHint={tr("Shows the receipt")}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <TransactionIcon kind={item.kind} />
      <View style={[styles.rowBody, !last && styles.divider]}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.rowTitle} numberOfLines={1}>
            {item.title}
          </Text>
          {meta ? (
            <Text style={styles.rowMeta} numberOfLines={1}>
              {meta}
            </Text>
          ) : null}
        </View>
        <Text style={styles.rowAmount}>
          {formatAmount(item.amount)}
          <Text style={styles.rowCurrency}> {currency}</Text>
        </Text>
      </View>
    </Pressable>
  );
}

export default function TransactionScreen(props) {
  return (
    <ThemeScope>
      <TransactionContent {...props} />
    </ThemeScope>
  );
}

function TransactionContent() {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  useStatusBarFor(c);
  const router = useRouter();
  const user = useSelector((state) => state.auth.user);
  const currency = getCurrencyLabel(user);
  const { data, isLoading, isError, error, refetch, isRefetching } = useStudentTransactions(user?.id);
  const transactions = useMemo(() => toTransactions(data), [data]);
  const [filter, setFilter] = useState("all");

  const totals = useMemo(() => transactionTotals(transactions), [transactions]);
  const counts = useMemo(() => {
    const out = { all: transactions.length, tuition: 0, registration: 0, additional: 0 };
    for (const t of transactions) out[t.kind] += 1;
    return out;
  }, [transactions]);
  const groups = useMemo(
    () => groupByMonth(filter === "all" ? transactions : transactions.filter((t) => t.kind === filter)),
    [transactions, filter],
  );

  const open = (transaction) => SheetManager.show("transaction-sheet", { payload: { transaction, currency, scheme: c.scheme } });
  // A payment notification opens its receipt (?reference=).
  useOpenFromLink("reference", transactions, open, (item, ref) => item.reference === ref);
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
          <Pressable onPress={goBack} hitSlop={12} accessibilityRole="button" accessibilityLabel={tr("Go back")} style={styles.back}>
            <Back width={22} height={22} color={c.textPrimary} />
          </Pressable>
          <Text style={styles.title} accessibilityRole="header">{tr("Transactions")}</Text>
        </View>

        {isLoading || !user?.id ? (
          <FinanceSkeleton tabs={4} rows={4} />
        ) : isError ? (
          <QueryError error={error} onRetry={refetch} />
        ) : transactions.length ? (
          <>
            <Summary totals={totals} currency={currency} />

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginHorizontal: -20 }}
              contentContainerStyle={styles.tabs}
              accessibilityRole="tablist"
            >
              {FILTERS.filter((f) => f.key === "all" || counts[f.key] > 0).map((f) => (
                <FilterTab
                  key={f.key}
                  label={f.label}
                  count={counts[f.key]}
                  selected={filter === f.key}
                  onPress={() => setFilter(f.key)}
                />
              ))}
            </ScrollView>

            <View style={{ gap: 20 }} key={filter}>
              {groups.map((group, g) => (
                <Animated.View key={group.key} entering={FadeInDown.duration(260).delay(Math.min(g, 6) * 50)} style={{ gap: 8 }}>
                  <View style={styles.monthRow}>
                    <Text style={styles.month}>{group.title}</Text>
                    <Text style={styles.monthTotal}>
                      {formatAmount(group.total)} {currency}
                    </Text>
                  </View>
                  <View style={styles.card}>
                    {group.items.map((item, i) => (
                      <TransactionRow
                        key={item.id}
                        item={item}
                        currency={currency}
                        last={i === group.items.length - 1}
                        onPress={() => open(item)}
                      />
                    ))}
                  </View>
                </Animated.View>
              ))}
            </View>
          </>
        ) : (
          <EmptyState mascot="sad" title={tr("No payments yet")} message={tr("Fees you pay will be listed here with a receipt.")} />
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
    bar: { flexDirection: "row", height: 8, borderRadius: 4, overflow: "hidden", gap: 2 },
    legend: { flexDirection: "row", flexWrap: "wrap", columnGap: 20, rowGap: 8 },
    legendItem: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
    legendDot: { width: 8, height: 8, borderRadius: 4, marginTop: 6 },
    legendLabel: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 18, color: c.textSecondary },
    legendValue: { fontFamily: "Poppins_600SemiBold", fontSize: 13, lineHeight: 18, color: c.textPrimary },

    tabs: { flexDirection: "row", gap: 8, paddingHorizontal: 20 },

    monthRow: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", paddingHorizontal: 4 },
    month: {
      fontFamily: "Poppins_500Medium",
      fontSize: 12,
      letterSpacing: 0.8,
      textTransform: "uppercase",
      color: c.textSecondary,
    },
    monthTotal: { fontFamily: "Poppins_500Medium", fontSize: 12, color: muted },
    card: {
      backgroundColor: c.card,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: c.border,
      overflow: "hidden",
    },
    row: { flexDirection: "row", alignItems: "center", gap: 12, paddingLeft: 14 },
    rowPressed: { backgroundColor: c.pressed },
    rowBody: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10, minHeight: 66, paddingVertical: 10, paddingRight: 16 },
    divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
    rowTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 14, lineHeight: 20, color: c.textPrimary },
    rowMeta: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 18, color: c.textSecondary },
    rowAmount: { flexShrink: 0, fontFamily: "Poppins_700Bold", fontSize: 14, color: c.textPrimary },
    rowCurrency: { fontFamily: "Poppins_500Medium", fontSize: 11, color: muted },
  });
};
