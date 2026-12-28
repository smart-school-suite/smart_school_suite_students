import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Back } from "../../assets/icons/Back";
import { EditLine } from "../../assets/icons/EditLine";
import { openPhotoSheet } from "../../components/profile/ProfilePhoto";
import { useProfilePhoto } from "../../hooks/useProfilePhoto";
import { getDisplayName } from "../../utils/student";
import { t } from "../../i18n/t";

/**
 * The profile photo full screen on black, WhatsApp style, with the edit
 * button in the top bar. Leaves by itself once the photo is removed.
 */
export default function PhotoScreen() {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const { user, sources, hasPhoto, status, progress } = useProfilePhoto();
  const [attempt, setAttempt] = useState(0);
  const key = sources.join("|");
  useEffect(() => setAttempt(0), [key]);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/profile/Profile");
  };

  useEffect(() => {
    if (!hasPhoto && status === "idle") goBack();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasPhoto, status]);

  const side = Math.min(width, height - 160);
  const uri = sources[attempt];
  const name = getDisplayName(user);

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="light" />
      <View style={styles.bar}>
        <Pressable onPress={goBack} hitSlop={12} accessibilityRole="button" accessibilityLabel={t("Go back")} style={styles.barButton}>
          <Back width={24} height={24} color="#ffffff" />
        </Pressable>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.title} accessibilityRole="header">{t("Profile photo")}</Text>
          {name ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {name}
            </Text>
          ) : null}
        </View>
        <Pressable
          onPress={openPhotoSheet}
          disabled={status !== "idle"}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={t("Edit profile photo")}
          style={({ pressed }) => [styles.barButton, pressed && { opacity: 0.6 }, status !== "idle" && { opacity: 0.4 }]}
        >
          <EditLine width={24} height={24} color="#ffffff" />
        </Pressable>
      </View>

      <View style={styles.stage}>
        {uri ? (
          <Image
            key={uri}
            source={{ uri }}
            style={{ width: side, height: side }}
            resizeMode="cover"
            accessibilityLabel={name ? t("{0}'s profile photo", [name]) : t("Profile photo")}
            onError={() => setAttempt((n) => n + 1)}
          />
        ) : null}
        {status === "uploading" ? (
          <View style={styles.pill}>
            <Text style={styles.pillText}>{t("Updating… {0}%", [Math.round(progress * 100)])}</Text>
          </View>
        ) : null}
        {status === "removing" ? (
          <View style={styles.pill}>
            <Text style={styles.pillText}>{t("Removing…")}</Text>
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#000000" },
  bar: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 8, height: 56 },
  barButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  title: { fontFamily: "Poppins_600SemiBold", fontSize: 17, color: "#ffffff" },
  subtitle: { fontFamily: "Poppins_400Regular", fontSize: 12, color: "rgba(255,255,255,0.7)" },
  stage: { flex: 1, alignItems: "center", justifyContent: "center" },
  pill: {
    position: "absolute",
    bottom: 32,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.15)",
  },
  pillText: { fontFamily: "Poppins_500Medium", fontSize: 13, color: "#ffffff" },
});
