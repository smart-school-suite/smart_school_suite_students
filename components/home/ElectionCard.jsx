import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { CheckFilled } from "../../assets/icons/CheckFilled";
import { colorPrimitives } from "../../constants/theme";
import { windowLabel } from "../../utils/electionData";
import Pill from "./Pill";

const c = colorPrimitives;

// What each phase looks like and offers. The action is the one thing the
// student can do now: a solid button when it needs them, an outline one when
// it is only a look.
const PHASES = {
  vote: {
    pill: { label: "Voting open", color: c.danger[700], backgroundColor: c.danger[50], live: true },
    action: "Cast your vote",
    solid: true,
    bar: c.light.colorPrimary,
    track: c.primary[100],
    countdownColor: c.danger[700],
  },
  apply: {
    pill: { label: "Applications open", color: c.primary[700], backgroundColor: c.primary[50] },
    action: "Apply to stand",
    solid: true,
    bar: c.light.colorPrimary,
    track: c.primary[100],
    countdownColor: c.primary[700],
  },
  soon: {
    pill: { label: "Coming up", color: c.light.colorTextSecondary, backgroundColor: "#eef2f5" },
    action: "See positions",
    solid: false,
    countdownColor: c.light.colorTextSecondary,
  },
  voted: {
    pill: { label: "You voted", color: c.fern[700], backgroundColor: c.fern[50] },
    action: "View election",
    solid: false,
    bar: c.fern[500],
    track: c.fern[100],
    countdownColor: c.light.colorTextSecondary,
  },
  results: {
    pill: { label: "Closed", color: c.light.colorTextMuted, backgroundColor: "#eef1f3" },
    action: "See results",
    solid: false,
    countdownColor: c.light.colorTextMuted,
  },
};

/**
 * One election on Home, read top to bottom: what phase it is in and how long
 * that lasts, which election, a line about it, the window that matters now,
 * and the one action it offers. `election` comes from toElectionCard.
 */
export default function ElectionCard({ election, width, onAction }) {
  const p = PHASES[election.phase] ?? PHASES.soon;
  const dates = windowLabel(election.start, election.end);
  const pill =
    election.phase === "results" && election.resultsOut ? { ...p.pill, label: "Results out" } : p.pill;

  return (
    <View
      style={[styles.card, { width }, election.phase === "vote" && styles.cardUrgent]}
      accessible={false}
    >
      <View style={styles.topRow}>
        <Pill
          {...pill}
          icon={election.phase === "voted" ? <CheckFilled width={12} height={12} color={c.fern[700]} /> : null}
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
          <Text style={styles.description} numberOfLines={2}>
            {election.description}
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
              accessibilityLabel={`${election.windowName} window`}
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
          pressed && (p.solid ? { backgroundColor: c.primary[600] } : { backgroundColor: c.light.colorSurface }),
        ]}
      >
        <Text style={[styles.buttonText, p.solid ? styles.solidText : styles.outlineText]}>{p.action}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: c.light.colorBorder,
    padding: 16,
    gap: 14,
  },
  cardUrgent: { borderColor: c.primary[200] },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  countdown: { fontFamily: "Poppins_600SemiBold", fontSize: 12, flexShrink: 1, textAlign: "right" },
  heading: { gap: 4 },
  title: { fontFamily: "Poppins_700Bold", fontSize: 17, lineHeight: 24, color: c.light.colorTextPrimary },
  description: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 20, color: c.light.colorTextSecondary },
  window: {
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: c.light.colorSurface,
    borderWidth: 1,
    borderColor: c.light.colorBorder,
  },
  windowHead: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 10 },
  windowName: {
    fontFamily: "Poppins_500Medium",
    fontSize: 11,
    letterSpacing: 0.6,
    textTransform: "uppercase",
    color: c.light.colorTextMuted,
  },
  windowDates: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.light.colorTextPrimary, flexShrink: 1 },
  track: { height: 4, borderRadius: 2, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 2 },
  button: { height: 48, borderRadius: 999, alignItems: "center", justifyContent: "center", marginTop: "auto" },
  solid: { backgroundColor: c.light.colorPrimary },
  outline: { borderWidth: 1, borderColor: c.light.colorBorder, backgroundColor: "#ffffff" },
  buttonText: { fontFamily: "Poppins_600SemiBold", fontSize: 14 },
  solidText: { color: "#ffffff" },
  outlineText: { color: c.light.colorTextPrimary },
});
