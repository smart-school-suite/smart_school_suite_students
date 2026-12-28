import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import ActionSheet, { SheetManager } from "react-native-actions-sheet";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CacheFilled } from "../../assets/icons/CacheFilled";
import { Tick } from "../../assets/icons/Tick";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { cachedDataSize, clearCachedData, formatBytes } from "../../utils/appCache";
import { t } from "../../i18n/t";

/**
 * Asks before clearing the loaded data, then says how much was freed.
 * Opened with SheetManager.show("clear-cache-sheet").
 */
export default function ClearCacheSheet(props) {
  return (
    <ThemeScope>
      <ClearCacheSheetBody {...props} />
    </ThemeScope>
  );
}

const KEPT = ["You stay signed in", "Dark mode and notification settings", "Nothing is deleted from your school account"];

function ClearCacheSheetBody(props) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [size] = useState(() => cachedDataSize(queryClient));
  const [phase, setPhase] = useState("ask"); // ask | clearing | done
  const [freed, setFreed] = useState(0);

  const close = () => SheetManager.hide(props.sheetId);

  const clear = async () => {
    if (phase !== "ask") return;
    setPhase("clearing");
    const bytes = await clearCachedData(queryClient);
    setFreed(bytes);
    setPhase("done");
  };

  const done = phase === "done";
  const busy = phase === "clearing";

  return (
    <ActionSheet
      id={props.sheetId}
      gestureEnabled={!busy}
      closeOnTouchBackdrop={!busy}
      indicatorStyle={styles.handle}
      containerStyle={styles.container}
    >
      <View style={[styles.content, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <View style={[styles.iconWrap, done && { backgroundColor: c.successSoft }]}>
          {done ? (
            <Tick width={28} height={28} color={c.successText} />
          ) : (
            <CacheFilled width={28} height={28} color={c.accentIcon} />
          )}
        </View>

        <View style={{ gap: 6, alignItems: "center" }}>
          <Text style={styles.title} accessibilityRole="header" accessibilityLiveRegion="polite">
            {done ? t("Cache cleared") : t("Clear cache?")}
          </Text>
          <Text style={styles.message}>
            {done
              ? freed > 0
                ? t("Cleared about {0}. Fresh copies load from your school as you use the app.", [formatBytes(freed)])
                : t("Fresh copies load from your school as you use the app.")
              : t("Removes the timetables, courses, results, fees and notifications the app is holding, and loads fresh copies from your school. Use it if something looks out of date.")}
          </Text>
        </View>

        {done ? null : (
          <View style={styles.box}>
            <View style={styles.boxHead}>
              <Text style={styles.boxLabel}>{t("Data held by the app")}</Text>
              <Text style={styles.boxValue}>{size > 0 ? t("About {0}", [formatBytes(size)]) : formatBytes(size)}</Text>
            </View>
            <View style={styles.boxDivider} />
            <Text style={styles.boxLabel}>{t("Kept")}</Text>
            {KEPT.map((line) => (
              <View key={line} style={styles.keptRow}>
                <Tick width={14} height={14} color={c.successText} />
                <Text style={styles.keptText}>{t(line)}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={styles.actions}>
          {done ? (
            <Pressable
              onPress={close}
              accessibilityRole="button"
              style={({ pressed }) => [styles.button, styles.primary, pressed && { opacity: 0.85 }]}
            >
              <Text style={styles.primaryText}>{t("Done")}</Text>
            </Pressable>
          ) : (
            <>
              <Pressable
                onPress={clear}
                disabled={busy}
                accessibilityRole="button"
                accessibilityState={{ disabled: busy, busy }}
                style={({ pressed }) => [styles.button, styles.primary, (pressed || busy) && { opacity: 0.85 }]}
              >
                {busy ? <ActivityIndicator color="#ffffff" /> : <Text style={styles.primaryText}>{t("Clear cache")}</Text>}
              </Pressable>
              <Pressable
                onPress={close}
                disabled={busy}
                accessibilityRole="button"
                style={({ pressed }) => [styles.button, styles.cancel, pressed && { backgroundColor: c.pressed }]}
              >
                <Text style={styles.cancelText}>{t("Cancel")}</Text>
              </Pressable>
            </>
          )}
        </View>
      </View>
    </ActionSheet>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    container: { borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: c.sheet },
    handle: { width: 44, height: 5, backgroundColor: c.border, marginTop: 10 },
    content: { paddingHorizontal: 20, paddingTop: 20, gap: 20, alignItems: "stretch" },
    iconWrap: {
      alignSelf: "center",
      width: 64,
      height: 64,
      borderRadius: 32,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: c.primarySoft,
    },
    title: { fontFamily: "Poppins_700Bold", fontSize: 21, lineHeight: 29, color: c.textPrimary },
    message: {
      fontFamily: "Poppins_400Regular",
      fontSize: 14,
      lineHeight: 21,
      textAlign: "center",
      color: c.textSecondary,
      maxWidth: 330,
    },
    box: { gap: 8, padding: 14, borderRadius: 16, borderWidth: 1, borderColor: c.border, backgroundColor: c.cardMuted },
    boxHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
    boxLabel: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.scheme === "dark" ? c.textSecondary : c.textMuted },
    boxValue: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.textPrimary },
    boxDivider: { height: StyleSheet.hairlineWidth, backgroundColor: c.border },
    keptRow: { flexDirection: "row", alignItems: "center", gap: 8 },
    keptText: { fontFamily: "Poppins_400Regular", fontSize: 13, color: c.textPrimary },
    actions: { gap: 10 },
    button: { height: 52, borderRadius: 999, alignItems: "center", justifyContent: "center" },
    primary: { backgroundColor: c.primary },
    primaryText: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.onPrimary },
    cancel: { borderWidth: 1, borderColor: c.border },
    cancelText: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.textPrimary },
  });
