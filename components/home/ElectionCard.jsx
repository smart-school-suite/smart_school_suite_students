import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { CheckFilled } from "../../assets/icons/CheckFilled";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { windowLabel } from "../../utils/electionData";
import Pill from "./Pill";
import { richTextToPlain } from "../../utils/richText";
import { t } from "../../i18n/t";

// What each phase looks like and offers. The action is the one thing the
// student can do now: a solid button when it needs them, an outline one when
// it is only a look.
export const phases = (c) => ({
  vote: {
    pill: { label: t("Voting open"), color: c.liveText, backgroundColor: c.liveSoft, live: true },
    action: t("Cast your vote"),
    solid: true,
    bar: c.primary,
    track: c.primaryTrack,
    countdownColor: c.liveText,
  },
  apply: {
    pill: { label: t("Applications open"), color: c.primaryText, backgroundColor: c.primarySoft },
    action: t("Apply to stand"),
    solid: true,
    bar: c.primary,
    track: c.primaryTrack,
    countdownColor: c.primaryText,
  },
  soon: {
    pill: { label: t("Coming up"), color: c.textSecondary, backgroundColor: c.chip },
    action: t("See positions"),
    solid: false,
    countdownColor: c.textSecondary,
  },
  voted: {
    pill: { label: t("You voted"), color: c.successText, backgroundColor: c.successSoft },
    action: t("View election"),
    solid: false,
    bar: c.success,
    track: c.successTrack,
    countdownColor: c.textSecondary,
  },
  results: {
    pill: { label: t("Closed"), color: c.textMuted, backgroundColor: c.chipMuted },
    action: t("See results"),
    solid: false,
    countdownColor: c.textMuted,
  },
});

/**
 * One election on Home, read top to bottom: what phase it is in and how long
 * that lasts, which election, a line about it, the window that matters now,
 * and the one action it offers. `election` comes from toElectionCard.
 */
export default function ElectionCard({ election, width, onAction }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const PHASES = phases(c);
  const p = PHASES[election.phase] ?? PHASES.soon;
  const dates = windowLabel(election.start, election.end);
  const pill =
    election.phase === "results" && election.resultsOut ? { ...p.pill, label: t("Results out") } : p.pill;

  return (
    <View
      style={[styles.card, { width }, election.phase === "vote" && styles.cardUrgent]}
      accessible={false}
    >
      <View style={styles.topRow}>
        <Pill
          {...pill}
          icon={election.phase === "voted" ? <CheckFilled width={14} height={14} color={c.successText} /> : null}
        />
        {election.countdown ? (
          <Text style={[styles.countdown, { color: p.countdownColor }]} numberOfLines={1}>
            {election.countdown}
          </Text>
        ) : null}
      </View>

      <View style={styles.heading}>
        <Text style={styles.title} numberOfLines={2} accessibilityRole="header">
          {election.title}
        </Text>
        {election.description ? (
          <Text style={styles.description} numberOfLines={3}>
            {richTextToPlain(election.description)}
          </Text>
        ) : null}
      </View>

      {dates ? (
        <View style={styles.window}>
          <View style={styles.windowHead}>
            <Text style={styles.windowName}>{election.windowName}</Text>
            <Text style={styles.windowDates} numberOfLines={1}>
              {dates}
            </Text>
          </View>
          {p.bar ? (
            <View
              style={[styles.track, { backgroundColor: p.track }]}
              accessible
              accessibilityRole="progressbar"
              accessibilityLabel={t("{0} window", [election.windowName])}
              accessibilityValue={{ min: 0, max: 100, now: Math.round(election.progress * 100) }}
            >
              <View style={[styles.fill, { width: `${Math.round(election.progress * 100)}%`, backgroundColor: p.bar }]} />
            </View>
          ) : null}
        </View>
      ) : null}

      <Pressable
        onPress={onAction}
        accessibilityRole={Platform.OS === "web" ? undefined : "button"}
        accessibilityLabel={`${p.action}, ${election.title}`}
        style={({ pressed }) => [
          styles.button,
          p.solid ? styles.solid : styles.outline,
          pressed && (p.solid ? { backgroundColor: c.primaryPressed } : { backgroundColor: c.pressed }),
        ]}
      >
        <Text style={[styles.buttonText, p.solid ? styles.solidText : styles.outlineText]}>{p.action}</Text>
      </Pressable>
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
  card: {
    backgroundColor: c.card,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: c.border,
    padding: 20,
    gap: 18,
  },
  cardUrgent: { borderColor: c.primaryBorder },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  countdown: { fontFamily: "Poppins_600SemiBold", fontSize: 13, flexShrink: 1, textAlign: "right" },
  heading: { gap: 6 },
  title: { fontFamily: "Poppins_700Bold", fontSize: 20, lineHeight: 28, color: c.textPrimary },
  description: { fontFamily: "Poppins_400Regular", fontSize: 14, lineHeight: 21, color: c.textSecondary },
  window: {
    gap: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: c.cardMuted,
    borderWidth: 1,
    borderColor: c.border,
  },
  windowHead: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 10 },
  windowName: {
    fontFamily: "Poppins_500Medium",
    fontSize: 12,
    letterSpacing: 0.6,
    textTransform: "uppercase",
    color: c.scheme === "dark" ? c.textSecondary : c.textMuted,
  },
  windowDates: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.textPrimary, flexShrink: 1 },
  track: { height: 6, borderRadius: 3, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 3 },
  button: { height: 54, borderRadius: 999, alignItems: "center", justifyContent: "center", marginTop: "auto" },
  solid: { backgroundColor: c.primary },
  outline: { borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
  buttonText: { fontFamily: "Poppins_600SemiBold", fontSize: 15 },
  solidText: { color: c.onPrimary },
  outlineText: { color: c.textPrimary },
  });
