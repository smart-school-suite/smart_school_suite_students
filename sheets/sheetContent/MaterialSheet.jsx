import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import ActionSheet, { ScrollView } from "react-native-actions-sheet";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { fileLine } from "../../components/material/MaterialCard";
import { DownloadState } from "../../components/material/MaterialAction";
import { useDownloads } from "../../hooks/api/material/useMaterials";
import { useSheetScrollStyle } from "../../hooks/useSheetScrollStyle";
import { t } from "../../i18n/t";
import { openSavedMaterial } from "../../services/materialDisk";
import { materialDownloads } from "../../services/materialDownloads";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { formatDay } from "../../utils/additionalFeeData";

/** One material: what it is for, and its file. Payload: { material }. */
export default function MaterialSheet(props) {
  return (
    <ThemeScope>
      <MaterialSheetBody {...props} />
    </ThemeScope>
  );
}

function MaterialSheetBody({ sheetId, payload }) {
  const material = payload?.material ?? {};
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const scrollStyle = useSheetScrollStyle();
  const downloads = useDownloads();
  const saved = Boolean(downloads.saved[material.id]);
  const active = downloads.active[material.id];
  const going = active && active.status !== "failed";
  const [opening, setOpening] = useState(false);
  const [problem, setProblem] = useState(null);

  const open = async () => {
    if (opening) return;
    setOpening(true);
    setProblem(null);
    try {
      if (await materialDownloads.has(material.id)) await openSavedMaterial(downloads.owner, downloads.saved[material.id].material);
      else setProblem(t("This file is no longer on your phone. Download it again."));
    } catch (error) {
      setProblem(error.shown ? error.message : t("This file could not be opened. Please try again."));
    } finally {
      setOpening(false);
    }
  };
  const remove = () => {
    setProblem(null);
    materialDownloads.remove(material.id).catch(() => {});
  };

  const published = material.published_at ? new Date(material.published_at) : null;
  const by = [material.uploaded_by?.name, published && formatDay(published, true)].filter(Boolean).join(" · ");

  return (
    <ActionSheet id={sheetId} gestureEnabled indicatorStyle={styles.handle} containerStyle={styles.container}>
      <ScrollView style={scrollStyle} contentContainerStyle={styles.content}>
        <View style={{ gap: 4 }}>
          <Text style={styles.title} accessibilityRole="header">
            {material.title}
          </Text>
          <Text style={styles.meta}>{fileLine(material)}</Text>
          {by ? <Text style={styles.meta}>{by}</Text> : null}
        </View>
        {material.description ? (
          <Text style={styles.description} selectable>
            {material.description}
          </Text>
        ) : null}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <DownloadState active={active} />
        {problem ? (
          <Text style={styles.problem} accessibilityRole="alert">
            {problem}
          </Text>
        ) : null}
        {saved ? (
          <>
            <SheetButton label={t("Open")} busy={opening} onPress={open} primary />
            <SheetButton label={t("Remove from phone")} onPress={remove} />
          </>
        ) : going ? (
          <SheetButton label={t("Cancel download")} onPress={() => materialDownloads.cancel(material.id)} />
        ) : (
          <SheetButton
            label={active ? t("Try Again") : t("Download")}
            onPress={() => {
              setProblem(null);
              materialDownloads.download(material);
            }}
            primary
          />
        )}
      </View>
    </ActionSheet>
  );
}

function SheetButton({ label, onPress, primary = false, busy = false }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      onPress={onPress}
      disabled={busy}
      accessibilityRole="button"
      accessibilityState={{ busy }}
      style={({ pressed }) => [styles.button, primary ? styles.primary : styles.plain, pressed && { opacity: 0.8 }]}
    >
      {busy ? <ActivityIndicator color={c.onPrimary} /> : <Text style={[styles.buttonText, primary && { color: c.onPrimary }]}>{label}</Text>}
    </Pressable>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    container: { borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: c.sheet },
    handle: { width: 44, height: 5, backgroundColor: c.border, marginTop: 10 },
    content: { paddingHorizontal: 20, paddingTop: 12, gap: 16 },
    title: { fontFamily: "Poppins_700Bold", fontSize: 21, lineHeight: 29, color: c.textPrimary },
    meta: { fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 20, color: c.textSecondary },
    description: { fontFamily: "Poppins_400Regular", fontSize: 15, lineHeight: 23, color: c.textPrimary },
    footer: { paddingHorizontal: 20, paddingTop: 16, gap: 10 },
    problem: { fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 19, color: c.dangerStrong },
    button: { height: 52, borderRadius: 999, alignItems: "center", justifyContent: "center" },
    primary: { backgroundColor: c.primary },
    plain: { borderWidth: 1, borderColor: c.border },
    buttonText: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.textPrimary },
  });
