import { Pressable, StyleSheet, Text, View } from "react-native";
import { CancelFilled } from "../../assets/icons/CancelFilled";
import { Download } from "../../assets/icons/Download";
import { Tick } from "../../assets/icons/Tick";
import { t } from "../../i18n/t";
import { materialDownloads } from "../../services/materialDownloads";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";

/** The quick action of a material: get it, stop getting it, or a tick once it is on the phone. */
export default function MaterialAction({ material, saved, active }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  if (saved) {
    return (
      <View style={[styles.round, { backgroundColor: c.successSoft }]} accessible accessibilityLabel={t("On your phone")}>
        <Tick width={18} height={18} color={c.successText} />
      </View>
    );
  }
  const going = active && active.status !== "failed";
  return (
    <Pressable
      onPress={() => (going ? materialDownloads.cancel(material.id) : materialDownloads.download(material))}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={going ? t("Cancel the download of {0}", [material.title]) : t("Download {0}", [material.title])}
      style={({ pressed }) => [styles.round, pressed && { backgroundColor: c.pressed }]}
    >
      {going ? <CancelFilled width={22} height={22} color={c.textSecondary} /> : <Download width={22} height={22} color={c.primaryText} />}
    </Pressable>
  );
}

/** How far a download is, or why it stopped. Nothing otherwise. */
export function DownloadState({ active }) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  if (!active) return null;
  if (active.status === "failed") {
    return (
      <Text style={[styles.text, { color: c.dangerStrong }]} accessibilityRole="alert">
        {active.error}
      </Text>
    );
  }
  const percent = Math.round(active.progress * 100);
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.text}>{active.status === "preparing" ? t("Starting…") : t("Downloading {0}%", [percent])}</Text>
      <View style={styles.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: percent }}>
        <View style={[styles.fill, { width: `${percent}%` }]} />
      </View>
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    round: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", flexShrink: 0, backgroundColor: c.primarySoft },
    text: { fontFamily: "Poppins_500Medium", fontSize: 13, lineHeight: 19, color: c.textSecondary },
    track: { height: 6, borderRadius: 3, backgroundColor: c.primaryTrack, overflow: "hidden" },
    fill: { height: 6, borderRadius: 3, backgroundColor: c.primary },
  });
