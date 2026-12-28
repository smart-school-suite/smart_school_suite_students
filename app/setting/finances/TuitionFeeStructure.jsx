import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle } from "react-native-svg";
import { useSelector } from "react-redux";
import { Back } from "../../../assets/icons/Back";
import { CheckFilled } from "../../../assets/icons/CheckFilled";
import { Forward } from "../../../assets/icons/Forward";
import { InfoLine } from "../../../assets/icons/InfoLine";
import { WarningFilled } from "../../../assets/icons/WarningFilled";
import { TransactionIcon } from "../../../components/finance/transactionParts";
import FilterTab from "../../../components/ui/FilterTab";
import FinanceSkeleton from "../../../components/finance/FinanceSkeleton";
import { EmptyState, QueryError } from "../../../components/ui/QueryState";
import { useStudentFeeSchedule, useStudentTransactions } from "../../../hooks/api/finance/useStudentFinance";
import { ThemeScope, useColors, useThemedStyles } from "../../../theme/ThemeScope";
import { useStatusBarFor } from "../../../theme/useStatusBarFor";
import { formatAmount, getCurrencyLabel } from "../../../utils/student";
import { shortWhen, toTransactions } from "../../../utils/transactionData";
import { defaultLevelId, dueText, formatDay, stateLabel, toTuitionLevels } from "../../../utils/tuitionData";
import { t as tr, tn } from "../../../i18n/t";

const PAYMENTS_SHOWN = 4;

// Colour per installment state, for the palette in scope: green once paid on
// time, amber when paid late or due soon, red only when overdue, blue while
// part paid.
const toneFor = (state, c) => {
  const amber = { fg: c.warnText, bg: c.warnSoft };
  return (
    {
      onTime: { fg: c.successText, bg: c.successSoft, node: c.success },
      late: { ...amber, node: c.success },
      overdue: { fg: c.dangerStrong, bg: c.dangerSoft, node: c.danger },
      partial: { fg: c.primaryText, bg: c.primarySoft, node: c.primary },
      soon: { ...amber, node: c.warnBar },
    }[state] ?? { fg: c.textSecondary, bg: c.chip, node: c.border }
  );
};

function ProgressRing({ percent, size = 104, stroke = 10, color }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const r = (size - stroke) / 2;
  const length = 2 * Math.PI * r;
  const done = Math.max(0, Math.min(100, percent)) / 100;
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={c.border} strokeWidth={stroke} fill="none" opacity={0.6} />
        {done > 0 ? (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={color}
            strokeWidth={stroke}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${length * done} ${length}`}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        ) : null}
      </Svg>
      <Text style={styles.ringValue}>{`${Math.floor(percent)}%`}</Text>
      <Text style={styles.ringLabel}>{tr("paid")}</Text>
    </View>
  );
}

/** "Due in 5 days · 16 Dec" when close, "Due 11 Jan 2027 · in 31 days" when not. */
function nextDueText(next) {
  if (!next.dueDate || next.daysLeft === null) return dueText(next);
  if (next.daysLeft <= 14) return `${dueText(next)} · ${formatDay(next.dueDate, false)}`;
  return `${dueText(next)} · ${tn(next.daysLeft, "in {0} day", "in {0} days")}`;
}

/** How much of the level's tuition is paid, what is left, and what needs attention. */
function Summary({ level, currency }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const done = level.left <= 0;
  const color = done ? c.success : level.overdue ? c.danger : c.primary;
  const count = level.installments.length;
  return (
    <View style={styles.summary}>
      <View style={styles.summaryTop}>
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={tr("Share of tuition paid")}
          accessibilityValue={{ min: 0, max: 100, now: Math.floor(level.percent) }}
        >
          <ProgressRing percent={level.percent} color={color} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.summaryLabel}>{tr("Paid")}</Text>
          <Text style={styles.summaryAmount} numberOfLines={1} adjustsFontSizeToFit>
            {formatAmount(level.paid)}
            <Text style={styles.summaryCurrency}> {currency}</Text>
          </Text>
          <Text style={styles.summaryMeta}>{tr("of {0} {1}", [formatAmount(level.total), currency])}</Text>
          {!done ? (
            <Text style={[styles.leftText, level.overdue && { color: c.dangerStrong }]}>{tr("{0} {1} left", [formatAmount(level.left), currency])}</Text>
          ) : null}
        </View>
      </View>

      {done ? (
        <View style={[styles.banner, { backgroundColor: c.successSoft }]}>
          <CheckFilled width={18} height={18} color={c.success} />
          <Text style={[styles.bannerText, { color: c.successText }]}>{tr("Tuition fully paid for {0}", [level.short])}</Text>
        </View>
      ) : level.overdue ? (
        <View style={[styles.banner, { backgroundColor: c.dangerSoft }]}>
          <WarningFilled width={18} height={18} color={c.dangerStrong} />
          <Text style={[styles.bannerText, { color: c.dangerStrong }]}>
            {tn(level.overdue, "{0} installment is overdue · {1} {2}", "{0} installments are overdue · {1} {2}", [formatAmount(level.overdueAmount), currency])}
          </Text>
        </View>
      ) : level.next ? (
        <View style={styles.next}>
          <Text style={styles.nextLabel}>{tr("Next payment")}</Text>
          <View style={styles.nextRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.nextName}>{level.next.name}</Text>
              <Text style={[styles.nextDue, level.next.state === "soon" && { color: c.warnText }]}>
                {nextDueText(level.next)}
              </Text>
            </View>
            <Text style={styles.nextAmount}>
              {formatAmount(level.next.left)}
              <Text style={styles.rowCurrency}> {currency}</Text>
            </Text>
          </View>
        </View>
      ) : null}

      {count ? (
        <View style={styles.stats}>
          <Stat value={`${level.completed}/${count}`} label={tr("Completed")} />
          <Stat value={String(level.onTime)} label={tr("On time")} color={level.onTime ? c.successText : null} />
          <Stat value={String(level.late)} label={tr("Late")} color={level.late ? c.warnText : null} />
        </View>
      ) : null}
    </View>
  );
}

function Stat({ value, label, color }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={[styles.statValue, color && { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function Node({ installment, index }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const tone = toneFor(installment.state, c);
  if (installment.completed) return <CheckFilled width={26} height={26} color={tone.node} />;
  if (installment.state === "overdue") {
    return (
      <View style={[styles.node, { backgroundColor: c.dangerSoft, borderColor: c.dangerBorder }]}>
        <WarningFilled width={14} height={14} color={c.dangerStrong} />
      </View>
    );
  }
  const active = installment.state === "partial" || installment.state === "soon";
  return (
    <View style={[styles.node, { borderColor: active ? tone.node : c.border, backgroundColor: c.card }]}>
      <Text style={[styles.nodeText, active && { color: tone.fg }]}>{installment.number ?? index + 1}</Text>
    </View>
  );
}

function InstallmentItem({ installment, index, last, currency }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const i = installment;
  const tone = toneFor(i.state, c);
  const showBar = !i.completed && i.paid > 0;
  const meta = [i.share !== null ? tr("{0}% of tuition", [Math.round(i.share)]) : null, i.dueDate ? `Due ${formatDay(i.dueDate)}` : tr("No due date")]
    .filter(Boolean)
    .join(" · ");
  return (
    <View style={styles.item}>
      <View style={styles.rail}>
        <Node installment={i} index={index} />
        {!last ? <View style={[styles.line, i.completed && { backgroundColor: c.successRail }]} /> : null}
      </View>
      <View
        style={[styles.itemCard, i.state === "overdue" && { borderColor: c.dangerBorder }, last && { marginBottom: 0 }]}
        accessible
        accessibilityLabel={`${i.name}, ${formatAmount(i.expected)} ${currency}, ${stateLabel(i)}, ${meta}`}
      >
        <View style={styles.itemTop}>
          <Text style={styles.itemName} numberOfLines={1}>
            {i.name}
          </Text>
          <View style={[styles.chip, { backgroundColor: tone.bg }]}>
            <Text style={[styles.chipText, { color: tone.fg }]}>{stateLabel(i)}</Text>
          </View>
        </View>
        <Text style={styles.itemMeta}>{meta}</Text>
        <Text style={[styles.itemAmount, i.completed && { color: c.textSecondary }]}>
          {formatAmount(i.expected)}
          <Text style={styles.rowCurrency}> {currency}</Text>
        </Text>
        {showBar ? (
          <View style={{ gap: 6 }}>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${i.percent}%`, backgroundColor: tone.node }]} />
            </View>
            <Text style={styles.itemFoot}>
              {formatAmount(i.paid)}{" "}{tr("paid ·")}{" "}<Text style={{ color: tone.fg }}>{tr("{0} left", [formatAmount(i.left)])}</Text>
            </Text>
          </View>
        ) : !i.completed && i.state !== "upcoming" ? (
          <Text style={[styles.itemFoot, { color: tone.fg }]}>{dueText(i)}</Text>
        ) : null}
      </View>
    </View>
  );
}

function PaymentRow({ payment, currency, last }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      onPress={() => SheetManager.show("transaction-sheet", { payload: { transaction: payment, currency, scheme: c.scheme } })}
      accessibilityRole={Platform.OS === "web" ? undefined : "button"}
      accessibilityLabel={`${payment.title}, ${formatAmount(payment.amount)} ${currency}`}
      accessibilityHint={tr("Shows the receipt")}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <TransactionIcon kind="tuition" size={36} />
      <View style={[styles.rowBody, !last && styles.divider]}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.rowTitle} numberOfLines={1}>
            {payment.method ?? payment.title}
          </Text>
          <Text style={styles.rowMeta} numberOfLines={1}>
            {shortWhen(payment.date) ?? tr("Date not recorded")}
          </Text>
        </View>
        <Text style={styles.rowAmount}>
          {formatAmount(payment.amount)}
          <Text style={styles.rowCurrency}> {currency}</Text>
        </Text>
      </View>
    </Pressable>
  );
}

export default function TuitionFeeScreen(props) {
  return (
    <ThemeScope>
      <TuitionFeeContent {...props} />
    </ThemeScope>
  );
}

function TuitionFeeContent() {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  useStatusBarFor(c);
  const router = useRouter();
  const user = useSelector((state) => state.auth.user);
  const currency = getCurrencyLabel(user);
  const schedule = useStudentFeeSchedule(user?.id);
  // The recent payments list is extra: if it fails the page still shows.
  const history = useStudentTransactions(user?.id);
  const levels = useMemo(() => toTuitionLevels(schedule.data), [schedule.data]);
  const payments = useMemo(() => toTransactions(history.data).filter((t) => t.kind === "tuition"), [history.data]);
  // The level the student picked, else the one that needs attention.
  const [picked, setLevelId] = useState(null);
  const levelId = picked ?? defaultLevelId(levels);
  const refreshing = schedule.isRefetching || history.isRefetching;
  const refresh = () => Promise.all([schedule.refetch(), history.refetch()]);
  const level = useMemo(() => levels.find((l) => l.id === levelId) ?? levels[levels.length - 1], [levels, levelId]);

  const goBack = () => (router.canGoBack() ? router.back() : router.replace("/setting"));
  const subtitle = level ? [level.name, level.academicYears.join(", ")].filter(Boolean).join(" · ") : null;
  // A level can span academic years; label the installments when it does.
  const multiYear = (level?.academicYears.length ?? 0) > 1;

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={c.textSecondary} colors={[c.primary]} />}
      >
        <View style={styles.header}>
          <Pressable onPress={goBack} hitSlop={12} accessibilityRole="button" accessibilityLabel={tr("Go back")} style={styles.back}>
            <Back width={22} height={22} color={c.textPrimary} />
          </Pressable>
          <Text style={styles.title} accessibilityRole="header">{tr("Tuition fee")}</Text>
        </View>

        {schedule.isLoading || !user?.id ? (
          <FinanceSkeleton tabs={2} tabsFirst summaryHeight={320} />
        ) : schedule.isError ? (
          <QueryError error={schedule.error} onRetry={schedule.refetch} />
        ) : !level ? (
          <EmptyState mascot="sad" title={tr("No tuition fee yet")} message={tr("Your tuition fee and its installments will show here once your school bills it.")} />
        ) : (
          <>
            {levels.length > 1 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginHorizontal: -20 }}
                contentContainerStyle={styles.tabs}
                accessibilityRole="tablist"
              >
                {levels.map((l) => (
                  <FilterTab
                    key={l.id}
                    label={l.short}
                    selected={l.id === level.id}
                    onPress={() => setLevelId(l.id)}
                    renderIcon={
                      l.left <= 0 ? () => <CheckFilled width={16} height={16} color={c.success} /> : undefined
                    }
                  />
                ))}
              </ScrollView>
            ) : null}

            <Animated.View key={level.id} entering={FadeInDown.duration(260)} style={{ gap: 20 }}>
              <View style={{ gap: 8 }}>
                {subtitle ? <Text style={styles.sectionTitle}>{subtitle}</Text> : null}
                <Summary level={level} currency={currency} />
              </View>

              {level.installments.length ? (
                <View style={{ gap: 12 }}>
                  <View style={styles.sectionRow}>
                    <Text style={styles.sectionTitle}>{tr("Installments")}</Text>
                    <Text style={styles.sectionMeta}>{tr("{0} of {1} paid", [level.completed, level.installments.length])}</Text>
                  </View>
                  <View>
                    {level.installments.map((inst, i) => (
                      <View key={inst.id}>
                        {multiYear && inst.academicYear && inst.academicYear !== level.installments[i - 1]?.academicYear ? (
                          <Text style={[styles.yearLabel, i > 0 && { marginTop: 4 }]}>{inst.academicYear}</Text>
                        ) : null}
                        <InstallmentItem
                          installment={inst}
                          index={i}
                          last={i === level.installments.length - 1}
                          currency={currency}
                        />
                      </View>
                    ))}
                  </View>
                </View>
              ) : (
                <View style={styles.note}>
                  <InfoLine width={18} height={18} color={c.primaryText} />
                  <Text style={styles.noteText}>{tr("Your school has not set installments for this year yet, so the full amount is due as one payment.")}</Text>
                </View>
              )}

              {level.installments.length && level.left > 0 ? (
                <View style={styles.note}>
                  <InfoLine width={18} height={18} color={c.primaryText} />
                  <Text style={styles.noteText}>{tr("Each payment goes to the earliest unpaid installment first. Pay at your school's finance office; your progress updates once the payment is recorded.")}</Text>
                </View>
              ) : null}
            </Animated.View>

            {payments.length ? (
              <View style={{ gap: 8 }}>
                <View style={styles.sectionRow}>
                  <Text style={styles.sectionTitle}>{tr("Recent tuition payments")}</Text>
                  <Pressable
                    onPress={() => router.push("/setting/finances/Transaction")}
                    accessibilityRole="button"
                    hitSlop={8}
                    style={styles.seeAll}
                  >
                    <Text style={styles.seeAllText}>{tr("See all")}</Text>
                    <Forward width={14} height={14} color={c.primaryText} />
                  </Pressable>
                </View>
                <View style={styles.card}>
                  {payments.slice(0, PAYMENTS_SHOWN).map((p, i, list) => (
                    <PaymentRow key={p.id} payment={p} currency={currency} last={i === list.length - 1} />
                  ))}
                </View>
              </View>
            ) : null}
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
    tabs: { flexDirection: "row", gap: 8, paddingHorizontal: 20 },

    sectionRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 4 },
    sectionTitle: {
      fontFamily: "Poppins_500Medium",
      fontSize: 12,
      letterSpacing: 0.8,
      textTransform: "uppercase",
      color: c.textSecondary,
      paddingHorizontal: 4,
    },
    sectionMeta: { fontFamily: "Poppins_500Medium", fontSize: 12, color: muted },
    seeAll: { flexDirection: "row", alignItems: "center", gap: 2 },
    seeAllText: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.primaryText },

    summary: {
      gap: 16,
      padding: 18,
      borderRadius: 20,
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
    },
    summaryTop: { flexDirection: "row", alignItems: "center", gap: 18 },
    ringValue: { fontFamily: "Poppins_700Bold", fontSize: 22, lineHeight: 28, color: c.textPrimary },
    ringLabel: { fontFamily: "Poppins_500Medium", fontSize: 11, lineHeight: 14, color: muted },
    summaryLabel: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.textSecondary },
    summaryAmount: { fontFamily: "Poppins_700Bold", fontSize: 26, lineHeight: 34, color: c.textPrimary },
    summaryCurrency: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.textSecondary },
    summaryMeta: { fontFamily: "Poppins_400Regular", fontSize: 13, color: c.textSecondary },
    leftText: { marginTop: 4, fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.primaryText },

    banner: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 12 },
    bannerText: { flexShrink: 1, fontFamily: "Poppins_600SemiBold", fontSize: 13 },
    next: { gap: 6, padding: 12, borderRadius: 14, backgroundColor: c.cardMuted, borderWidth: 1, borderColor: c.border },
    nextLabel: { fontFamily: "Poppins_500Medium", fontSize: 11, letterSpacing: 0.6, textTransform: "uppercase", color: muted },
    nextRow: { flexDirection: "row", alignItems: "center", gap: 10 },
    nextName: { fontFamily: "Poppins_600SemiBold", fontSize: 14, lineHeight: 20, color: c.textPrimary },
    nextDue: { fontFamily: "Poppins_500Medium", fontSize: 12, lineHeight: 18, color: c.textSecondary },
    nextAmount: { fontFamily: "Poppins_700Bold", fontSize: 15, color: c.textPrimary },

    stats: { flexDirection: "row", gap: 8 },
    stat: { flex: 1, paddingVertical: 10, paddingHorizontal: 8, borderRadius: 14, backgroundColor: c.cardMuted, alignItems: "center" },
    statValue: { fontFamily: "Poppins_700Bold", fontSize: 17, lineHeight: 24, color: c.textPrimary },
    statLabel: { fontFamily: "Poppins_500Medium", fontSize: 11, lineHeight: 15, color: muted, textAlign: "center" },

    yearLabel: { marginLeft: 40, marginBottom: 8, fontFamily: "Poppins_600SemiBold", fontSize: 12, color: c.textSecondary },
    item: { flexDirection: "row", gap: 12 },
    rail: { width: 28, alignItems: "center", paddingTop: 16 },
    node: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: "center", justifyContent: "center" },
    nodeText: { fontFamily: "Poppins_700Bold", fontSize: 12, color: muted },
    line: { flex: 1, width: 2, marginTop: 4, marginBottom: -12, borderRadius: 1, backgroundColor: c.border },
    itemCard: {
      flex: 1,
      gap: 4,
      padding: 14,
      marginBottom: 12,
      borderRadius: 18,
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
    },
    itemTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
    itemName: { flex: 1, fontFamily: "Poppins_600SemiBold", fontSize: 15, lineHeight: 22, color: c.textPrimary },
    chip: { paddingVertical: 3, paddingHorizontal: 9, borderRadius: 999 },
    chipText: { fontFamily: "Poppins_600SemiBold", fontSize: 11 },
    itemMeta: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 18, color: c.textSecondary },
    itemAmount: { marginTop: 2, fontFamily: "Poppins_700Bold", fontSize: 18, lineHeight: 26, color: c.textPrimary },
    itemFoot: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.textSecondary },
    track: { height: 6, borderRadius: 3, backgroundColor: c.primarySoft, overflow: "hidden" },
    fill: { height: "100%", borderRadius: 3 },

    note: { flexDirection: "row", gap: 10, padding: 14, borderRadius: 16, backgroundColor: c.primarySoft },
    noteText: { flex: 1, fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 20, color: c.noteText },

    card: { backgroundColor: c.card, borderRadius: 20, borderWidth: 1, borderColor: c.border, overflow: "hidden" },
    row: { flexDirection: "row", alignItems: "center", gap: 12, paddingLeft: 14 },
    rowPressed: { backgroundColor: c.pressed },
    rowBody: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10, minHeight: 60, paddingVertical: 10, paddingRight: 16 },
    divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
    rowTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 14, lineHeight: 20, color: c.textPrimary },
    rowMeta: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 18, color: c.textSecondary },
    rowAmount: { flexShrink: 0, fontFamily: "Poppins_700Bold", fontSize: 14, color: c.textPrimary },
    rowCurrency: { fontFamily: "Poppins_500Medium", fontSize: 11, color: muted },
  });
};
