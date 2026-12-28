import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import ActionSheet, { ScrollView, SheetManager } from "react-native-actions-sheet";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSheetScrollStyle } from "../../hooks/useSheetScrollStyle";
import { CalendarLine } from "../../assets/icons/CalendarLine";
import { ExamLine } from "../../assets/icons/ExamLine";
import { Level } from "../../assets/icons/Level";
import { Repeat } from "../../assets/icons/Repeat";
import { SchoolLine } from "../../assets/icons/SchoolLine";
import { Star } from "../../assets/icons/Star";
import { CourseCode } from "../../components/course/courseParts";
import { PaymentPill, attemptLabel } from "../../components/resit/resitParts";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { formatAmount } from "../../utils/student";
import { dateLocale, t, tn } from "../../i18n/t";

const formatDate = (value) => {
  const d = value ? new Date(value) : null;
  if (!d || isNaN(d.getTime())) return null;
  return d.toLocaleDateString(dateLocale(), { day: "numeric", month: "short", year: "numeric" });
};

function SectionTitle({ children }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Text style={styles.sectionTitle} accessibilityRole="header">
      {children}
    </Text>
  );
}

function FeeRow({ label, value, strong }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.feeRow}>
      <Text style={[styles.feeLabel, strong && styles.feeLabelStrong]}>{label}</Text>
      <Text style={[styles.feeValue, strong && styles.feeValueStrong]}>{value}</Text>
    </View>
  );
}

function DetailRow({ icon, label, value }) {
  const styles = useThemedStyles(makeStyles);
  if (!value && value !== 0) return null;
  return (
    <View style={styles.detailRow}>
      <View style={styles.detailIcon}>{icon}</View>
      <View style={{ flexShrink: 1 }}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue}>{value}</Text>
      </View>
    </View>
  );
}

/**
 * Everything about one resit. Opened with
 * SheetManager.show("resit-sheet", { payload: { resit, currency, scheme } }),
 * where `scheme` ("dark" or "light") matches the page it was opened from.
 */
export default function ResitSheet(props) {
  return (
    <ThemeScope scheme={props?.payload?.scheme === "dark" ? "dark" : "light"}>
      <ResitSheetBody {...props} />
    </ThemeScope>
  );
}

function ResitSheetBody(props) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const scrollStyle = useSheetScrollStyle();
  const r = props?.payload?.resit ?? {};
  const currency = props?.payload?.currency ?? "FCFA";
  const money = (v) => `${formatAmount(v)} ${currency}`;
  const lastPaid = formatDate(r.lastPaidAt);
  const graded = r.score !== null && r.score !== undefined;
  const passed = /pass/i.test(String(r.gradeStatus ?? ""));
  const iconColor = c.accentIcon;
  const meta = [r.isCarryOver ? "Carry-over" : r.semester, r.academicYear].filter(Boolean).join(" · ");

  return (
    <ActionSheet id={props.sheetId} gestureEnabled indicatorStyle={styles.handle} containerStyle={styles.container}>
      <ScrollView style={scrollStyle} contentContainerStyle={{ paddingBottom: 8 }}>
        <View style={styles.content}>
          <View style={styles.topRow}>
            <CourseCode code={r.code} large />
            <PaymentPill status={r.status} />
          </View>

          <View style={{ gap: 4 }}>
            <Text style={styles.title} accessibilityRole="header">
              {r.title}
            </Text>
            {meta ? <Text style={styles.meta}>{meta}</Text> : null}
          </View>

          <View style={styles.balanceCard}>
            <Text style={styles.balanceLabel}>{r.balance > 0 ? t("Left to pay") : t("Resit fee paid")}</Text>
            <Text style={styles.balanceValue}>
              {formatAmount(r.balance > 0 ? r.balance : r.fee)}
              <Text style={styles.balanceCurrency}> {currency}</Text>
            </Text>
            <View style={styles.feeRows}>
              <FeeRow label={t("Resit fee")} value={money(r.fee)} />
              <FeeRow label={t("Paid so far")} value={money(r.paid)} />
              <View style={styles.feeDivider} />
              <FeeRow label={t("Balance")} value={money(r.balance)} strong />
            </View>
            <Text style={styles.payments}>
              {r.transactions
                ? `${tn(r.transactions, "{0} payment", "{0} payments")}${lastPaid ? t(" · last on {0}", [lastPaid]) : ""}`
                : t("No payments yet")}
            </Text>
          </View>

          <View style={styles.section}>
            <SectionTitle>{t("Result")}</SectionTitle>
            {graded ? (
              <View style={[styles.result, passed ? styles.resultPassed : styles.resultFailed]}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.resultTitle}>{passed ? t("Passed") : t("Failed")}</Text>
                  <Text style={styles.resultText}>{t("Resit score {0} / 20", [r.score])}</Text>
                </View>
                {r.grade ? (
                  <View style={styles.grade}>
                    <Text style={[styles.gradeText, { color: passed ? c.okText : c.dangerStrong }]}>{r.grade}</Text>
                  </View>
                ) : null}
              </View>
            ) : (
              <View style={styles.empty}>
                <Text style={styles.muted}>{t("Not graded yet. Your score will show here once resit results are released.")}</Text>
              </View>
            )}
          </View>

          <View style={styles.section}>
            <SectionTitle>{t("Details")}</SectionTitle>
            <View style={styles.details}>
              <DetailRow icon={<ExamLine width={18} height={18} color={iconColor} />} label={t("Failed in")} value={r.examName} />
              <DetailRow
                icon={<CalendarLine width={18} height={18} color={iconColor} />}
                label={t("Semester")}
                value={[r.semester, r.academicYear].filter(Boolean).join(", ")}
              />
              <DetailRow
                icon={<Repeat width={18} height={18} color={iconColor} />}
                label={t("Attempt")}
                value={`${attemptLabel(r.attempts)}${r.isCarryOver ? " · carried over" : ""}`}
              />
              <DetailRow
                icon={<Star width={18} height={18} color={iconColor} />}
                label={t("Credits")}
                value={tn(r.credit, "{0} credit", "{0} credits")}
              />
              <DetailRow icon={<SchoolLine width={18} height={18} color={iconColor} />} label={t("Specialty")} value={r.specialty} />
              <DetailRow icon={<Level width={18} height={18} color={iconColor} />} label={t("Level")} value={r.level} />
            </View>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <TouchableOpacity style={styles.button} accessibilityRole="button" onPress={() => SheetManager.hide(props.sheetId)}>
          <Text style={styles.buttonText}>{t("Done")}</Text>
        </TouchableOpacity>
      </View>
    </ActionSheet>
  );
}

const makeStyles = (c) => {
  const muted = c.scheme === "dark" ? c.textSecondary : c.textMuted;
  return StyleSheet.create({
    container: { borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: c.sheet },
    handle: { width: 44, height: 5, backgroundColor: c.border, marginTop: 10 },
    content: { paddingHorizontal: 20, paddingTop: 12, gap: 18 },
    topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
    title: { fontFamily: "Poppins_700Bold", fontSize: 21, lineHeight: 29, color: c.textPrimary },
    meta: { fontFamily: "Poppins_500Medium", fontSize: 13, color: muted },
    balanceCard: { padding: 16, borderRadius: 16, backgroundColor: c.primarySoft, gap: 2 },
    balanceLabel: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.textSecondary },
    balanceValue: { fontFamily: "Poppins_700Bold", fontSize: 28, lineHeight: 36, color: c.noteText },
    balanceCurrency: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.textSecondary },
    feeRows: { gap: 6, marginTop: 10 },
    feeRow: { flexDirection: "row", justifyContent: "space-between" },
    feeLabel: { fontFamily: "Poppins_400Regular", fontSize: 13, color: c.textSecondary },
    feeLabelStrong: { fontFamily: "Poppins_600SemiBold", color: c.textPrimary },
    feeValue: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.textPrimary },
    feeValueStrong: { fontFamily: "Poppins_700Bold" },
    feeDivider: { height: 1, backgroundColor: c.primaryTrack },
    payments: { marginTop: 8, fontFamily: "Poppins_400Regular", fontSize: 12, color: muted },
    section: { gap: 10 },
    sectionTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.textPrimary },
    result: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 16 },
    resultPassed: { backgroundColor: c.successSoft },
    resultFailed: { backgroundColor: c.dangerSoft },
    resultTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.textPrimary },
    resultText: { fontFamily: "Poppins_400Regular", fontSize: 13, color: c.textSecondary },
    grade: {
      width: 48,
      height: 48,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: c.card,
    },
    gradeText: { fontFamily: "Poppins_700Bold", fontSize: 20 },
    empty: { padding: 14, borderRadius: 16, borderWidth: 1, borderStyle: "dashed", borderColor: c.border },
    muted: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 20, color: muted },
    details: {
      gap: 12,
      padding: 14,
      borderRadius: 16,
      backgroundColor: c.cardMuted,
      borderWidth: 1,
      borderColor: c.border,
    },
    detailRow: { flexDirection: "row", alignItems: "center", gap: 12 },
    detailIcon: {
      width: 36,
      height: 36,
      borderRadius: 10,
      backgroundColor: c.primarySoft,
      alignItems: "center",
      justifyContent: "center",
    },
    detailLabel: { fontFamily: "Poppins_500Medium", fontSize: 12, color: muted },
    detailValue: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.textPrimary },
    footer: { paddingHorizontal: 20, paddingTop: 12 },
    button: {
      height: 52,
      borderRadius: 999,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: c.primary,
    },
    buttonText: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.onPrimary },
  });
};
