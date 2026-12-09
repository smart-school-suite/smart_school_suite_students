import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import ActionSheet, { ScrollView, SheetManager } from "react-native-actions-sheet";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CalendarLine } from "../../assets/icons/CalendarLine";
import { ExamLine } from "../../assets/icons/ExamLine";
import { Level } from "../../assets/icons/Level";
import { Repeat } from "../../assets/icons/Repeat";
import { SchoolLine } from "../../assets/icons/SchoolLine";
import { Star } from "../../assets/icons/Star";
import { CourseCode } from "../../components/course/courseParts";
import { PaymentPill, attemptLabel } from "../../components/resit/resitParts";
import { colorPrimitives } from "../../constants/theme";
import { formatAmount } from "../../utils/student";

const c = colorPrimitives;

const formatDate = (value) => {
  const d = value ? new Date(value) : null;
  if (!d || isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};

function SectionTitle({ children }) {
  return (
    <Text style={styles.sectionTitle} accessibilityRole="header">
      {children}
    </Text>
  );
}

function FeeRow({ label, value, strong }) {
  return (
    <View style={styles.feeRow}>
      <Text style={[styles.feeLabel, strong && styles.feeLabelStrong]}>{label}</Text>
      <Text style={[styles.feeValue, strong && styles.feeValueStrong]}>{value}</Text>
    </View>
  );
}

function DetailRow({ icon, label, value }) {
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

/** Everything about one resit. Opened with SheetManager.show("resit-sheet", { payload: { resit, currency } }). */
export default function ResitSheet(props) {
  const insets = useSafeAreaInsets();
  const r = props?.payload?.resit ?? {};
  const currency = props?.payload?.currency ?? "FCFA";
  const money = (v) => `${formatAmount(v)} ${currency}`;
  const lastPaid = formatDate(r.lastPaidAt);
  const graded = r.score !== null && r.score !== undefined;
  const passed = /pass/i.test(String(r.gradeStatus ?? ""));
  const iconColor = c.primary[700];
  const meta = [r.isCarryOver ? "Carry-over" : r.semester, r.academicYear].filter(Boolean).join(" · ");

  return (
    <ActionSheet id={props.sheetId} gestureEnabled indicatorStyle={styles.handle} containerStyle={styles.container}>
      <ScrollView style={{ maxHeight: 640 }} contentContainerStyle={{ paddingBottom: 8 }}>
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
            <Text style={styles.balanceLabel}>{r.balance > 0 ? "Left to pay" : "Resit fee paid"}</Text>
            <Text style={styles.balanceValue}>
              {formatAmount(r.balance > 0 ? r.balance : r.fee)}
              <Text style={styles.balanceCurrency}> {currency}</Text>
            </Text>
            <View style={styles.feeRows}>
              <FeeRow label="Resit fee" value={money(r.fee)} />
              <FeeRow label="Paid so far" value={money(r.paid)} />
              <View style={styles.feeDivider} />
              <FeeRow label="Balance" value={money(r.balance)} strong />
            </View>
            <Text style={styles.payments}>
              {r.transactions
                ? `${r.transactions} payment${r.transactions === 1 ? "" : "s"}${lastPaid ? ` · last on ${lastPaid}` : ""}`
                : "No payments yet"}
            </Text>
          </View>

          <View style={styles.section}>
            <SectionTitle>Result</SectionTitle>
            {graded ? (
              <View style={[styles.result, passed ? styles.resultPassed : styles.resultFailed]}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.resultTitle}>{passed ? "Passed" : "Failed"}</Text>
                  <Text style={styles.resultText}>Resit score {r.score} / 20</Text>
                </View>
                {r.grade ? (
                  <View style={styles.grade}>
                    <Text style={[styles.gradeText, { color: passed ? "#1f7a1f" : c.danger[700] }]}>{r.grade}</Text>
                  </View>
                ) : null}
              </View>
            ) : (
              <View style={styles.empty}>
                <Text style={styles.muted}>Not graded yet. Your score will show here once resit results are released.</Text>
              </View>
            )}
          </View>

          <View style={styles.section}>
            <SectionTitle>Details</SectionTitle>
            <View style={styles.details}>
              <DetailRow icon={<ExamLine width={18} height={18} color={iconColor} />} label="Failed in" value={r.examName} />
              <DetailRow
                icon={<CalendarLine width={18} height={18} color={iconColor} />}
                label="Semester"
                value={[r.semester, r.academicYear].filter(Boolean).join(", ")}
              />
              <DetailRow
                icon={<Repeat width={18} height={18} color={iconColor} />}
                label="Attempt"
                value={`${attemptLabel(r.attempts)}${r.isCarryOver ? " · carried over" : ""}`}
              />
              <DetailRow
                icon={<Star width={18} height={18} color={iconColor} />}
                label="Credits"
                value={`${r.credit} ${r.credit === 1 ? "credit" : "credits"}`}
              />
              <DetailRow icon={<SchoolLine width={18} height={18} color={iconColor} />} label="Specialty" value={r.specialty} />
              <DetailRow icon={<Level width={18} height={18} color={iconColor} />} label="Level" value={r.level} />
            </View>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <TouchableOpacity style={styles.button} accessibilityRole="button" onPress={() => SheetManager.hide(props.sheetId)}>
          <Text style={styles.buttonText}>Done</Text>
        </TouchableOpacity>
      </View>
    </ActionSheet>
  );
}

const styles = StyleSheet.create({
  container: { borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: "#ffffff" },
  handle: { width: 44, height: 5, backgroundColor: c.light.colorBorder, marginTop: 10 },
  content: { paddingHorizontal: 20, paddingTop: 12, gap: 18 },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  title: { fontFamily: "Poppins_700Bold", fontSize: 21, lineHeight: 29, color: c.light.colorTextPrimary },
  meta: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.light.colorTextMuted },
  balanceCard: { padding: 16, borderRadius: 16, backgroundColor: c.primary[50], gap: 2 },
  balanceLabel: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.light.colorTextSecondary },
  balanceValue: { fontFamily: "Poppins_700Bold", fontSize: 28, lineHeight: 36, color: c.primary[800] },
  balanceCurrency: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.light.colorTextSecondary },
  feeRows: { gap: 6, marginTop: 10 },
  feeRow: { flexDirection: "row", justifyContent: "space-between" },
  feeLabel: { fontFamily: "Poppins_400Regular", fontSize: 13, color: c.light.colorTextSecondary },
  feeLabelStrong: { fontFamily: "Poppins_600SemiBold", color: c.light.colorTextPrimary },
  feeValue: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.light.colorTextPrimary },
  feeValueStrong: { fontFamily: "Poppins_700Bold" },
  feeDivider: { height: 1, backgroundColor: c.primary[100] },
  payments: { marginTop: 8, fontFamily: "Poppins_400Regular", fontSize: 12, color: c.light.colorTextMuted },
  section: { gap: 10 },
  sectionTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.light.colorTextPrimary },
  result: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 16 },
  resultPassed: { backgroundColor: c.success[50] },
  resultFailed: { backgroundColor: c.danger[50] },
  resultTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.light.colorTextPrimary },
  resultText: { fontFamily: "Poppins_400Regular", fontSize: 13, color: c.light.colorTextSecondary },
  grade: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#ffffff",
  },
  gradeText: { fontFamily: "Poppins_700Bold", fontSize: 20 },
  empty: { padding: 14, borderRadius: 16, borderWidth: 1, borderStyle: "dashed", borderColor: c.light.colorBorder },
  muted: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 20, color: c.light.colorTextMuted },
  details: {
    gap: 12,
    padding: 14,
    borderRadius: 16,
    backgroundColor: c.light.colorSurface,
    borderWidth: 1,
    borderColor: c.light.colorBorder,
  },
  detailRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  detailIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: c.primary[50],
    alignItems: "center",
    justifyContent: "center",
  },
  detailLabel: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.light.colorTextMuted },
  detailValue: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.light.colorTextPrimary },
  footer: { paddingHorizontal: 20, paddingTop: 12 },
  button: {
    height: 52,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.light.colorPrimary,
  },
  buttonText: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: "#ffffff" },
});
