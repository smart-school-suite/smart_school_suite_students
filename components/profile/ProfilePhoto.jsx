import { useRouter } from "expo-router";
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { SheetManager } from "react-native-actions-sheet";
import Svg, { Circle } from "react-native-svg";
import { CameraLine } from "../../assets/icons/CameraLine";
import { useThemedStyles } from "../../theme/ThemeScope";
import { useProfilePhoto } from "../../hooks/useProfilePhoto";
import Avatar, { getInitials } from "../ui/Avatar";
import { t } from "../../i18n/t";

/** Upload progress drawn around the photo, as a white ring on a dimmed photo. */
function ProgressRing({ size, progress }) {
  const stroke = 4;
  const r = (size - stroke) / 2 - 6;
  const length = 2 * Math.PI * r;
  return (
    <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
      <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.35)" strokeWidth={stroke} fill="none" />
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        stroke="#ffffff"
        strokeWidth={stroke}
        fill="none"
        strokeLinecap="round"
        strokeDasharray={`${length} ${length}`}
        strokeDashoffset={length * (1 - Math.max(0.04, progress))}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
    </Svg>
  );
}

/** Opens the Camera / Gallery / Remove sheet. */
export const openPhotoSheet = () => SheetManager.show("profile-photo-sheet");

/**
 * The student's photo, WhatsApp style: tap it to see it full screen (or,
 * without a photo, to add one), or tap the camera badge to change it. While
 * a new photo uploads it shows straight away under a progress ring.
 */
export default function ProfilePhoto({ size = 150 }) {
  const styles = useThemedStyles(makeStyles);
  const router = useRouter();
  const { user, sources, hasPhoto, status, progress, error, dismissError } = useProfilePhoto();
  const uploading = status === "uploading";
  const removing = status === "removing";
  const badge = Math.round(size * 0.29);

  const open = () => {
    if (uploading || removing) return;
    if (hasPhoto) router.push("/profile/Photo");
    else openPhotoSheet();
  };

  return (
    <View style={styles.wrap}>
      <View style={{ width: size, height: size }}>
        <Pressable
          onPress={open}
          accessibilityRole={Platform.OS === "web" ? undefined : "imagebutton"}
          accessibilityLabel={hasPhoto ? t("Profile photo. Opens it full screen") : t("Add a profile photo")}
          accessibilityState={{ busy: uploading || removing }}
          style={({ pressed }) => pressed && { opacity: 0.9 }}
        >
          <Avatar
            sources={sources}
            initials={getInitials(user?.first_name, user?.last_name, user?.name)}
            size={size}
            accessibilityLabel={t("Profile photo")}
          />
          {uploading || removing ? (
            <View style={[styles.dim, { borderRadius: size / 2 }]}>
              {uploading ? <ProgressRing size={size} progress={progress} /> : null}
              {uploading ? (
                <Text style={styles.percent}>{`${Math.round(progress * 100)}%`}</Text>
              ) : (
                <ActivityIndicator color="#ffffff" />
              )}
            </View>
          ) : null}
        </Pressable>

        <Pressable
          onPress={openPhotoSheet}
          disabled={uploading || removing}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={hasPhoto ? t("Change profile photo") : t("Add profile photo")}
          style={({ pressed }) => [
            styles.badge,
            { width: badge, height: badge, borderRadius: badge / 2 },
            pressed && styles.badgePressed,
            (uploading || removing) && { opacity: 0.6 },
          ]}
        >
          <CameraLine width={Math.round(badge * 0.5)} height={Math.round(badge * 0.5)} color="#ffffff" />
        </Pressable>
      </View>

      {uploading ? <Text style={styles.status}>{t("Updating your photo…")}</Text> : null}
      {removing ? <Text style={styles.status}>{t("Removing your photo…")}</Text> : null}

      {error ? (
        <View style={styles.error} accessibilityRole="alert">
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.errorTitle}>{error.title}</Text>
            {error.message ? <Text style={styles.errorText}>{error.message}</Text> : null}
          </View>
          <Pressable onPress={dismissError} hitSlop={10} accessibilityRole="button" accessibilityLabel={t("Dismiss")}>
            <Text style={styles.dismiss}>{t("OK")}</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
  wrap: { alignItems: "center", gap: 10, alignSelf: "stretch" },
  dim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(7, 34, 51, 0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  percent: { fontFamily: "Poppins_600SemiBold", fontSize: 16, color: "#ffffff" },
  badge: {
    position: "absolute",
    right: 2,
    bottom: 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.primary,
    borderWidth: 3,
    borderColor: c.scheme === "dark" ? c.page : "#ffffff",
  },
  badgePressed: { backgroundColor: c.primaryPressed },
  status: { fontFamily: "Poppins_500Medium", fontSize: 12, color: c.scheme === "dark" ? c.textSecondary : c.textMuted },
  error: {
    alignSelf: "stretch",
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 14,
    backgroundColor: c.dangerSoft,
    borderWidth: 1,
    borderColor: c.dangerBorder,
  },
  errorTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.dangerTitle },
  errorText: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 18, color: c.dangerBody },
  dismiss: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: c.dangerStrong },
  });
