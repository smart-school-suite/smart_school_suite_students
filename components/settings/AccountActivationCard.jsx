import BadgeCheck from "lucide-react-native/icons/badge-check";
import { StyleSheet, Text, View } from "react-native";
import { useAccountActivation } from "../../hooks/api/profile/useAccountActivation";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { activationView } from "../../utils/accountActivation";
import { t } from "../../i18n/t";

const TONES = (c) => ({
  ok: { bg: c.okBg, text: c.okText, tile: c.successSoft, icon: c.success },
  warn: { bg: c.warnSoft, text: c.warnText, tile: c.warnSoft, icon: c.warnBar },
  danger: { bg: c.dangerSoft, text: c.danger, tile: c.dangerSoft, icon: c.danger },
});

/** Settings: the student's account activation (status, dates, days left). */
export default function AccountActivationCard({ studentId }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const { data, isLoading, isError } = useAccountActivation(studentId);
  const view = activationView(data);
  const tone = TONES(c)[view?.tone ?? "ok"];

  return (
    <View style={{ gap: 8 }}>
      <Text style={styles.sectionTitle}>{t("Account activation")}</Text>
      <View style={styles.card}>
        <View style={styles.top}>
          <View style={[styles.tile, { backgroundColor: view ? tone.tile : c.primarySoft }]}>
            <BadgeCheck size={20} color={view ? tone.icon : c.accentIcon} strokeWidth={2} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>{t("Student account")}</Text>
            <Text style={styles.headline} numberOfLines={2}>
              {view?.headline ?? (isLoading ? t("Checking your activation…") : isError ? t("Could not load your activation.") : "—")}
            </Text>
          </View>
          {view ? (
            <Text style={[styles.pill, { backgroundColor: tone.bg, color: tone.text }]}>{view.badge}</Text>
          ) : null}
        </View>
        {view?.rows?.length ? (
          <View style={styles.rows}>
            {view.rows.map((row) => (
              <View key={row.label} style={styles.row}>
                <Text style={styles.rowLabel}>{row.label}</Text>
                <Text style={styles.rowValue}>{row.value}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    sectionTitle: {
      fontFamily: "Poppins_500Medium",
      fontSize: 12,
      letterSpacing: 0.8,
      textTransform: "uppercase",
      color: c.textSecondary,
      paddingHorizontal: 4,
    },
    card: {
      backgroundColor: c.card,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: c.border,
      padding: 16,
      gap: 14,
    },
    top: { flexDirection: "row", alignItems: "center", gap: 12 },
    tile: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
    label: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 18, color: c.textSecondary },
    headline: { fontFamily: "Poppins_600SemiBold", fontSize: 15, lineHeight: 21, color: c.textPrimary },
    pill: {
      fontFamily: "Poppins_600SemiBold",
      fontSize: 11,
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 3,
      overflow: "hidden",
    },
    rows: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: c.border,
      paddingTop: 12,
      gap: 8,
    },
    row: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
    rowLabel: { fontFamily: "Poppins_400Regular", fontSize: 13, color: c.textSecondary },
    rowValue: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.textPrimary },
  });
