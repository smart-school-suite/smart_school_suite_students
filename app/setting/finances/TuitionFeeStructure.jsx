import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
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
import { EmptyState } from "../../../components/ui/QueryState";
import { colorPrimitives as c } from "../../../constants/theme";
import { studentTransactionsResponse } from "../../../mocks/transactions";
import { studentFeeScheduleResponse } from "../../../mocks/tuition";
import { formatAmount, getCurrencyLabel } from "../../../utils/student";
import { shortWhen, toTransactions } from "../../../utils/transactionData";
import { defaultLevelId, dueText, formatDay, stateLabel, toTuitionLevels } from "../../../utils/tuitionData";

// Until the API is wired in, the mocks stand in for its responses.
const MOCK_LEVELS = toTuitionLevels(studentFeeScheduleResponse);
const MOCK_PAYMENTS = toTransactions(studentTransactionsResponse).filter((t) => t.kind === "tuition");
const PAYMENTS_SHOWN = 4;

const AMBER = { fg: "#9a6700", bg: "#fff4d6" };
const NEUTRAL = { fg: c.light.colorTextSecondary, bg: "#eef2f5" };

// Colour per installment state: green once paid on time, amber when paid
// late or due soon, red only when overdue, blue while part paid.
const TONE = {
  onTime: { fg: c.fern[700], bg: c.fern[50], node: c.fern[500] },
  late: { ...AMBER, node: c.fern[500] },
  overdue: { fg: c.danger[700], bg: c.danger[50], node: c.danger[500] },
  partial: { fg: c.primary[700], bg: c.primary[50], node: c.light.colorPrimary },
  soon: { ...AMBER, node: "#d4a017" },
  upcoming: { ...NEUTRAL, node: c.light.colorBorder },
};

function ProgressRing({ percent, size = 104, stroke = 10, color }) {
  const r = (size - stroke) / 2;
  const length = 2 * Math.PI * r;
  const done = Math.max(0, Math.min(100, percent)) / 100;
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={c.light.colorBorder} strokeWidth={stroke} fill="none" opacity={0.6} />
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
      <Text style={styles.ringLabel}>paid</Text>
    </View>
  );
}

/** "Due in 5 days · 16 Dec" when close, "Due 11 Jan 2027 · in 31 days" when not. */
function nextDueText(next) {
  if (!next.dueDate || next.daysLeft === null) return dueText(next);
  if (next.daysLeft <= 14) return `${dueText(next)} · ${formatDay(next.dueDate, false)}`;
  return `${dueText(next)} · in ${next.daysLeft} days`;
}

/** How much of the level's tuition is paid, what is left, and what needs attention. */
function Summary({ level, currency }) {
  const done = level.left <= 0;
  const color = done ? c.fern[500] : level.overdue ? c.danger[500] : c.light.colorPrimary;
  const count = level.installments.length;
  return (
    <View style={styles.summary}>
      <View style={styles.summaryTop}>
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel="Share of tuition paid"
          accessibilityValue={{ min: 0, max: 100, now: Math.floor(level.percent) }}
        >
          <ProgressRing percent={level.percent} color={color} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.summaryLabel}>Paid</Text>
          <Text style={styles.summaryAmount} numberOfLines={1} adjustsFontSizeToFit>
            {formatAmount(level.paid)}
            <Text style={styles.summaryCurrency}> {currency}</Text>
          </Text>
          <Text style={styles.summaryMeta}>
            of {formatAmount(level.total)} {currency}
          </Text>
          {!done ? (
            <Text style={[styles.leftText, level.overdue && { color: c.danger[700] }]}>
              {formatAmount(level.left)} {currency} left
            </Text>
          ) : null}
        </View>
      </View>

      {done ? (
        <View style={[styles.banner, { backgroundColor: c.fern[50] }]}>
          <CheckFilled width={18} height={18} color={c.fern[500]} />
          <Text style={[styles.bannerText, { color: c.fern[700] }]}>Tuition fully paid for {level.short}</Text>
        </View>
      ) : level.overdue ? (
        <View style={[styles.banner, { backgroundColor: c.danger[50] }]}>
          <WarningFilled width={18} height={18} color={c.danger[700]} />
          <Text style={[styles.bannerText, { color: c.danger[700] }]}>
            {level.overdue === 1 ? "1 installment is" : `${level.overdue} installments are`} overdue ·{" "}
            {formatAmount(level.overdueAmount)} {currency}
          </Text>
        </View>
      ) : level.next ? (
        <View style={styles.next}>
          <Text style={styles.nextLabel}>Next payment</Text>
          <View style={styles.nextRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.nextName}>{level.next.name}</Text>
              <Text style={[styles.nextDue, level.next.state === "soon" && { color: AMBER.fg }]}>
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
          <Stat value={`${level.completed}/${count}`} label="Completed" />
          <Stat value={String(level.onTime)} label="On time" color={level.onTime ? c.fern[700] : null} />
          <Stat value={String(level.late)} label="Late" color={level.late ? AMBER.fg : null} />
        </View>
      ) : null}
    </View>
  );
}

function Stat({ value, label, color }) {
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={[styles.statValue, color && { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function Node({ installment, index }) {
  const tone = TONE[installment.state] ?? TONE.upcoming;
  if (installment.completed) return <CheckFilled width={26} height={26} color={tone.node} />;
  if (installment.state === "overdue") {
    return (
      <View style={[styles.node, { backgroundColor: c.danger[50], borderColor: c.danger[200] }]}>
        <WarningFilled width={14} height={14} color={c.danger[700]} />
      </View>
    );
  }
  const active = installment.state === "partial" || installment.state === "soon";
  return (
    <View style={[styles.node, { borderColor: active ? tone.node : c.light.colorBorder, backgroundColor: "#ffffff" }]}>
      <Text style={[styles.nodeText, active && { color: tone.fg }]}>{installment.number ?? index + 1}</Text>
    </View>
  );
}

function InstallmentItem({ installment, index, last, currency }) {
  const i = installment;
  const tone = TONE[i.state] ?? TONE.upcoming;
  const showBar = !i.completed && i.paid > 0;
  const meta = [i.share !== null ? `${Math.round(i.share)}% of tuition` : null, i.dueDate ? `Due ${formatDay(i.dueDate)}` : "No due date"]
    .filter(Boolean)
    .join(" · ");
  return (
    <View style={styles.item}>
      <View style={styles.rail}>
        <Node installment={i} index={index} />
        {!last ? <View style={[styles.line, i.completed && { backgroundColor: c.fern[200] }]} /> : null}
      </View>
      <View
        style={[styles.itemCard, i.state === "overdue" && { borderColor: c.danger[200] }, last && { marginBottom: 0 }]}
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
        <Text style={[styles.itemAmount, i.completed && { color: c.light.colorTextSecondary }]}>
          {formatAmount(i.expected)}
          <Text style={styles.rowCurrency}> {currency}</Text>
        </Text>
        {showBar ? (
          <View style={{ gap: 6 }}>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${i.percent}%`, backgroundColor: tone.node }]} />
            </View>
            <Text style={styles.itemFoot}>
              {formatAmount(i.paid)} paid · <Text style={{ color: tone.fg }}>{formatAmount(i.left)} left</Text>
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
  return (
    <Pressable
      onPress={() => SheetManager.show("transaction-sheet", { payload: { transaction: payment, currency } })}
      accessibilityRole={Platform.OS === "web" ? undefined : "button"}
      accessibilityLabel={`${payment.title}, ${formatAmount(payment.amount)} ${currency}`}
      accessibilityHint="Shows the receipt"
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <TransactionIcon kind="tuition" size={36} />
      <View style={[styles.rowBody, !last && styles.divider]}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.rowTitle} numberOfLines={1}>
            {payment.method ?? payment.title}
          </Text>
          <Text style={styles.rowMeta} numberOfLines={1}>
            {shortWhen(payment.date) ?? "Date not recorded"}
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

export default function TuitionFeeScreen({ levels = MOCK_LEVELS, payments = MOCK_PAYMENTS }) {
  const router = useRouter();
  const user = useSelector((state) => state.auth.user);
  const currency = getCurrencyLabel(user);
  const [levelId, setLevelId] = useState(() => defaultLevelId(levels));
  const level = useMemo(() => levels.find((l) => l.id === levelId) ?? levels[levels.length - 1], [levels, levelId]);

  const goBack = () => (router.canGoBack() ? router.back() : router.replace("/setting"));
  const subtitle = level ? [level.name, level.academicYears.join(", ")].filter(Boolean).join(" · ") : null;
  // A level can span academic years; label the installments when it does.
  const multiYear = (level?.academicYears.length ?? 0) > 1;

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable onPress={goBack} hitSlop={12} accessibilityRole="button" accessibilityLabel="Go back" style={styles.back}>
            <Back width={22} height={22} color={c.light.colorTextPrimary} />
          </Pressable>
          <Text style={styles.title} accessibilityRole="header">
            Tuition fee
          </Text>
        </View>

        {!level ? (
          <EmptyState mascot="sad" title="No tuition fee yet" message="Your tuition fee and its installments will show here once your school bills it." />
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
                      l.left <= 0 ? () => <CheckFilled width={16} height={16} color={c.fern[500]} /> : undefined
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
                    <Text style={styles.sectionTitle}>Installments</Text>
                    <Text style={styles.sectionMeta}>
                      {level.completed} of {level.installments.length} paid
                    </Text>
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
                  <InfoLine width={18} height={18} color={c.primary[700]} />
                  <Text style={styles.noteText}>
                    Your school has not set installments for this year yet, so the full amount is due as one payment.
                  </Text>
                </View>
              )}

              {level.installments.length && level.left > 0 ? (
                <View style={styles.note}>
                  <InfoLine width={18} height={18} color={c.primary[700]} />
                  <Text style={styles.noteText}>
                    Each payment goes to the earliest unpaid installment first. Pay at your school&apos;s finance office; your
                    progress updates once the payment is recorded.
                  </Text>
                </View>
              ) : null}
            </Animated.View>

            {payments.length ? (
              <View style={{ gap: 8 }}>
                <View style={styles.sectionRow}>
                  <Text style={styles.sectionTitle}>Recent tuition payments</Text>
                  <Pressable
                    onPress={() => router.push("/setting/finances/Transaction")}
                    accessibilityRole="button"
                    hitSlop={8}
                    style={styles.seeAll}
                  >
                    <Text style={styles.seeAllText}>See all</Text>
                    <Forward width={14} height={14} color={c.primary[600]} />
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

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.light.colorSurface },
  scroll: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 40, gap: 20 },
  // Same header as Settings: the title is centred on the screen and the back
  // button sits on top of the row at the left edge.
  header: { minHeight: 44, justifyContent: "center" },
  back: { position: "absolute", left: 0, zIndex: 1, padding: 4, marginLeft: -4 },
  title: { fontFamily: "Poppins_700Bold", fontSize: 20, lineHeight: 28, color: c.light.colorTextPrimary, textAlign: "center" },
  tabs: { flexDirection: "row", gap: 8, paddingHorizontal: 20 },

  sectionRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 4 },
  sectionTitle: {
    fontFamily: "Poppins_500Medium",
    fontSize: 12,
    letterSpacing: 0.8,
    textTransform: "uppercase",
    color: c.light.colorTextSecondary,
    paddingHorizontal: 4,
  },
  sectionMeta: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.light.colorTextMuted },
  seeAll: { flexDirection: "row", alignItems: "center", gap: 2 },
  seeAllText: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.primary[600] },

  summary: {
    gap: 16,
    padding: 18,
    borderRadius: 20,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: c.light.colorBorder,
  },
  summaryTop: { flexDirection: "row", alignItems: "center", gap: 18 },
  ringValue: { fontFamily: "Poppins_700Bold", fontSize: 22, lineHeight: 28, color: c.light.colorTextPrimary },
  ringLabel: { fontFamily: "Poppins_500Medium", fontSize: 11, lineHeight: 14, color: c.light.colorTextMuted },
  summaryLabel: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.light.colorTextSecondary },
  summaryAmount: { fontFamily: "Poppins_700Bold", fontSize: 26, lineHeight: 34, color: c.light.colorTextPrimary },
  summaryCurrency: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.light.colorTextSecondary },
  summaryMeta: { fontFamily: "Poppins_400Regular", fontSize: 13, color: c.light.colorTextSecondary },
  leftText: { marginTop: 4, fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.primary[700] },

  banner: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 12 },
  bannerText: { flexShrink: 1, fontFamily: "Poppins_600SemiBold", fontSize: 13 },
  next: { gap: 6, padding: 12, borderRadius: 14, backgroundColor: c.light.colorSurface, borderWidth: 1, borderColor: c.light.colorBorder },
  nextLabel: { fontFamily: "Poppins_500Medium", fontSize: 11, letterSpacing: 0.6, textTransform: "uppercase", color: c.light.colorTextMuted },
  nextRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  nextName: { fontFamily: "Poppins_600SemiBold", fontSize: 14, lineHeight: 20, color: c.light.colorTextPrimary },
  nextDue: { fontFamily: "Poppins_500Medium", fontSize: 12, lineHeight: 18, color: c.light.colorTextSecondary },
  nextAmount: { fontFamily: "Poppins_700Bold", fontSize: 15, color: c.light.colorTextPrimary },

  stats: { flexDirection: "row", gap: 8 },
  stat: { flex: 1, paddingVertical: 10, paddingHorizontal: 8, borderRadius: 14, backgroundColor: c.light.colorSurface, alignItems: "center" },
  statValue: { fontFamily: "Poppins_700Bold", fontSize: 17, lineHeight: 24, color: c.light.colorTextPrimary },
  statLabel: { fontFamily: "Poppins_500Medium", fontSize: 11, lineHeight: 15, color: c.light.colorTextMuted, textAlign: "center" },

  yearLabel: { marginLeft: 40, marginBottom: 8, fontFamily: "Poppins_600SemiBold", fontSize: 12, color: c.light.colorTextSecondary },
  item: { flexDirection: "row", gap: 12 },
  rail: { width: 28, alignItems: "center", paddingTop: 16 },
  node: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  nodeText: { fontFamily: "Poppins_700Bold", fontSize: 12, color: c.light.colorTextMuted },
  line: { flex: 1, width: 2, marginTop: 4, marginBottom: -12, borderRadius: 1, backgroundColor: c.light.colorBorder },
  itemCard: {
    flex: 1,
    gap: 4,
    padding: 14,
    marginBottom: 12,
    borderRadius: 18,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: c.light.colorBorder,
  },
  itemTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  itemName: { flex: 1, fontFamily: "Poppins_600SemiBold", fontSize: 15, lineHeight: 22, color: c.light.colorTextPrimary },
  chip: { paddingVertical: 3, paddingHorizontal: 9, borderRadius: 999 },
  chipText: { fontFamily: "Poppins_600SemiBold", fontSize: 11 },
  itemMeta: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 18, color: c.light.colorTextSecondary },
  itemAmount: { marginTop: 2, fontFamily: "Poppins_700Bold", fontSize: 18, lineHeight: 26, color: c.light.colorTextPrimary },
  itemFoot: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.light.colorTextSecondary },
  track: { height: 6, borderRadius: 3, backgroundColor: c.primary[50], overflow: "hidden" },
  fill: { height: "100%", borderRadius: 3 },

  note: { flexDirection: "row", gap: 10, padding: 14, borderRadius: 16, backgroundColor: c.primary[50] },
  noteText: { flex: 1, fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 20, color: c.primary[800] },

  card: { backgroundColor: "#ffffff", borderRadius: 20, borderWidth: 1, borderColor: c.light.colorBorder, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingLeft: 14 },
  rowPressed: { backgroundColor: c.primary[50] },
  rowBody: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10, minHeight: 60, paddingVertical: 10, paddingRight: 16 },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.light.colorBorder },
  rowTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 14, lineHeight: 20, color: c.light.colorTextPrimary },
  rowMeta: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 18, color: c.light.colorTextSecondary },
  rowAmount: { flexShrink: 0, fontFamily: "Poppins_700Bold", fontSize: 14, color: c.light.colorTextPrimary },
  rowCurrency: { fontFamily: "Poppins_500Medium", fontSize: 11, color: c.light.colorTextMuted },
});
