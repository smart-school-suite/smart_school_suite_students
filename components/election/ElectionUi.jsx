import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Back } from "../../assets/icons/Back";
import { CheckFilled } from "../../assets/icons/CheckFilled";
import { InfoLine } from "../../assets/icons/InfoLine";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { useStatusBarFor } from "../../theme/useStatusBarFor";
import { windowLabel } from "../../utils/electionData";
import { phases } from "../home/ElectionCard";
import Pill from "../home/Pill";

/**
 * The frame every election screen shares: a back button and centred title,
 * the scrolling content, and an optional footer pinned under it (the
 * screen's main action).
 */
export function ElectionScreen({ title, onBack, footer, children, scrollRef, refreshControl }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  useStatusBarFor(c);
  return (
    <SafeAreaView style={styles.screen} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="Go back" hitSlop={12} style={styles.back}>
          <Back width={22} height={22} color={c.textPrimary} />
        </Pressable>
        <Text style={styles.heading} accessibilityRole="header" numberOfLines={1}>
          {title}
        </Text>
      </View>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={refreshControl}
      >
        {children}
      </ScrollView>
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </SafeAreaView>
  );
}

/** Says the screen runs on sample data until elections are connected to the school. */
export function SampleDataNote() {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.sample} accessibilityRole="text">
      <InfoLine width={16} height={16} color={c.noteText} />
      <Text style={styles.sampleText}>Preview with sample data. Nothing you do here is sent to your school yet.</Text>
    </View>
  );
}

/** The election at the top of a screen: its phase, countdown, title and the window that matters now. */
export function ElectionSummary({ election }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  if (!election) return null;
  const PHASES = phases(c);
  const p = PHASES[election.phase] ?? PHASES.soon;
  const pill = election.phase === "results" && election.resultsOut ? { ...p.pill, label: "Results out" } : p.pill;
  const dates = windowLabel(election.start, election.end);
  return (
    <View style={styles.summary}>
      <View style={styles.summaryTop}>
        <Pill {...pill} icon={election.phase === "voted" ? <CheckFilled width={12} height={12} color={c.successText} /> : null} />
        {election.countdown ? (
          <Text style={[styles.countdown, { color: p.countdownColor }]} numberOfLines={1}>
            {election.countdown}
          </Text>
        ) : null}
      </View>
      <Text style={styles.summaryTitle} accessibilityRole="header">
        {election.title}
      </Text>
      {election.description ? <Text style={styles.summaryText}>{election.description}</Text> : null}
      {dates ? (
        <View style={styles.window}>
          <View style={styles.windowHead}>
            <Text style={styles.windowName}>{election.windowName}</Text>
            <Text style={styles.windowDates}>{dates}</Text>
          </View>
          {p.bar ? (
            <View style={[styles.track, { backgroundColor: p.track }]}>
              <View style={[styles.fill, { width: `${Math.round(election.progress * 100)}%`, backgroundColor: p.bar }]} />
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

/** A full-width button: "solid" (the main action), "outline" or "danger". */
export function ElectionButton({ label, onPress, variant = "solid", disabled = false, busy = false, accessibilityLabel }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const off = disabled || busy;
  const look = {
    solid: [styles.solid, styles.solidText, c.onPrimary, { backgroundColor: c.primaryPressed }],
    outline: [styles.outline, styles.outlineText, c.textPrimary, { backgroundColor: c.pressed }],
    danger: [styles.dangerBtn, styles.dangerText, c.dangerStrong, { backgroundColor: c.dangerPressed }],
  }[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: off, busy }}
      style={({ pressed }) => [styles.button, look[0], pressed && !off && look[3], disabled && styles.disabled]}
    >
      {busy ? <ActivityIndicator color={look[2]} /> : <Text style={[styles.buttonText, look[1]]}>{label}</Text>}
    </Pressable>
  );
}

/** A tinted note: "info" (primary), "success", "warn" or "danger". */
export function Notice({ tone = "info", title, children, action }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const t = {
    info: { bg: c.primarySoft, border: c.primaryBorder, title: c.noteText, text: c.textSecondary },
    success: { bg: c.successSoft, border: c.successBorder, title: c.successText, text: c.textSecondary },
    warn: { bg: c.warnSoft, border: c.warnSoft, title: c.warnText, text: c.textSecondary },
    danger: { bg: c.dangerSoft, border: c.dangerBorder, title: c.dangerTitle, text: c.dangerBody },
  }[tone];
  return (
    <View style={[styles.notice, { backgroundColor: t.bg, borderColor: t.border }]}>
      {title ? <Text style={[styles.noticeTitle, { color: t.title }]}>{title}</Text> : null}
      {children ? <Text style={[styles.noticeText, { color: t.text }]}>{children}</Text> : null}
      {action}
    </View>
  );
}

/** A section title with an optional caption on the right. */
export function SectionTitle({ title, caption }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.sectionHead}>
      <Text style={styles.sectionTitle} accessibilityRole="header">
        {title}
      </Text>
      {caption ? <Text style={styles.sectionCaption}>{caption}</Text> : null}
    </View>
  );
}

/** A small text link ("View profile", "Change"). */
export function TextLink({ label, onPress, accessibilityLabel }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable onPress={onPress} hitSlop={8} accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label}>
      {({ pressed }) => <Text style={[styles.link, pressed && { opacity: 0.6 }]}>{label}</Text>}
    </Pressable>
  );
}

/** The pill colours for a tone, in the current scheme. */
export const toneColors = (c, tone) =>
  ({
    success: { color: c.successText, backgroundColor: c.successSoft },
    warn: { color: c.warnText, backgroundColor: c.warnSoft },
    danger: { color: c.dangerStrong, backgroundColor: c.dangerSoft },
    muted: { color: c.textMuted, backgroundColor: c.chipMuted },
    info: { color: c.primaryText, backgroundColor: c.primarySoft },
  })[tone] ?? { color: c.textSecondary, backgroundColor: c.chip };

export const makeStyles = (c) => {
  const muted = c.scheme === "dark" ? c.textSecondary : c.textMuted;
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    header: { minHeight: 44, justifyContent: "center", marginHorizontal: 20, marginTop: 6 },
    back: { position: "absolute", left: 0, zIndex: 1, padding: 4, marginLeft: -4 },
    heading: {
      fontFamily: "Poppins_700Bold",
      fontSize: 20,
      lineHeight: 28,
      color: c.textPrimary,
      textAlign: "center",
      paddingHorizontal: 48,
    },
    scroll: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 32, gap: 18, flexGrow: 1 },
    footer: {
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 8,
      gap: 10,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: c.border,
      backgroundColor: c.background,
    },

    sample: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderRadius: 12,
      backgroundColor: c.primarySoft,
    },
    sampleText: { flex: 1, fontFamily: "Poppins_500Medium", fontSize: 12, lineHeight: 17, color: c.noteText },

    summary: { gap: 10, padding: 16, borderRadius: 20, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
    summaryTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
    countdown: { fontFamily: "Poppins_600SemiBold", fontSize: 12, flexShrink: 1, textAlign: "right" },
    summaryTitle: { fontFamily: "Poppins_700Bold", fontSize: 18, lineHeight: 26, color: c.textPrimary },
    summaryText: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 20, color: c.textSecondary },
    window: {
      gap: 8,
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderRadius: 14,
      backgroundColor: c.cardMuted,
      borderWidth: 1,
      borderColor: c.border,
    },
    windowHead: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 10 },
    windowName: { fontFamily: "Poppins_500Medium", fontSize: 11, letterSpacing: 0.6, textTransform: "uppercase", color: muted },
    windowDates: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.textPrimary, flexShrink: 1, textAlign: "right" },
    track: { height: 4, borderRadius: 2, overflow: "hidden" },
    fill: { height: "100%", borderRadius: 2 },

    button: { minHeight: 50, borderRadius: 999, alignItems: "center", justifyContent: "center", paddingHorizontal: 20 },
    solid: { backgroundColor: c.primary },
    outline: { borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
    dangerBtn: { borderWidth: 1, borderColor: c.dangerBorder, backgroundColor: c.card },
    disabled: { opacity: 0.45 },
    buttonText: { fontFamily: "Poppins_600SemiBold", fontSize: 15 },
    solidText: { color: c.onPrimary },
    outlineText: { color: c.textPrimary },
    dangerText: { color: c.dangerStrong },

    notice: { gap: 6, padding: 14, borderRadius: 16, borderWidth: 1 },
    noticeTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 14, lineHeight: 20 },
    noticeText: { fontFamily: "Poppins_400Regular", fontSize: 13, lineHeight: 19 },

    sectionHead: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 12 },
    sectionTitle: { fontFamily: "Poppins_700Bold", fontSize: 16, lineHeight: 24, color: c.textPrimary },
    sectionCaption: { fontFamily: "Poppins_500Medium", fontSize: 12, color: muted },
    link: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.scheme === "dark" ? c.primaryText : c.primary },
  });
};
