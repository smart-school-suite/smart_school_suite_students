import { useState } from "react";
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import ActionSheet, { SheetManager } from "react-native-actions-sheet";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CameraLine } from "../../assets/icons/CameraLine";
import { ImageLine } from "../../assets/icons/ImageLine";
import { TrashFilled } from "../../assets/icons/TrashFilled";
import { ThemeScope, useColors, useThemedStyles } from "../../theme/ThemeScope";
import { PHOTO_CHANGE_LIMIT, useProfilePhoto } from "../../hooks/useProfilePhoto";
import { t } from "../../i18n/t";

function Option({ icon, label, onPress }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.option, pressed && { opacity: 0.7 }]}
    >
      <View style={styles.optionIcon}>{icon}</View>
      <Text style={styles.optionLabel}>{label}</Text>
    </Pressable>
  );
}

/**
 * Change or remove the profile photo, WhatsApp style: Camera and Gallery
 * side by side, and a bin in the header that asks before removing.
 * Opened with SheetManager.show("profile-photo-sheet"). Follows the dark
 * mode choice.
 */
export default function ProfilePhotoSheet(props) {
  return (
    <ThemeScope>
      <ProfilePhotoSheetBody {...props} />
    </ThemeScope>
  );
}

function ProfilePhotoSheetBody(props) {
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const { hasPhoto, status, choose, remove } = useProfilePhoto();
  const [confirming, setConfirming] = useState(false);
  const removing = status === "removing";
  const close = () => SheetManager.hide(props.sheetId);

  // The picker is a screen of its own, so the sheet gets out of the way first.
  const pick = async (source) => {
    await close();
    choose(source);
  };

  const confirmRemove = async () => {
    const removed = await remove();
    if (removed) close();
    else setConfirming(false);
  };

  return (
    <ActionSheet
      id={props.sheetId}
      gestureEnabled={!removing}
      closeOnTouchBackdrop={!removing}
      indicatorStyle={styles.handle}
      containerStyle={styles.container}
      onClose={() => setConfirming(false)}
    >
      <View style={[styles.content, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        {confirming ? (
          <>
            <View style={styles.dangerIcon}>
              <TrashFilled width={26} height={26} color={c.dangerStrong} />
            </View>
            <View style={{ gap: 6, alignItems: "center" }}>
              <Text style={styles.title} accessibilityRole="header">{t("Remove profile photo?")}</Text>
              <Text style={styles.message}>{t("Your initials will show instead until you add a new photo.")}</Text>
            </View>
            <View style={{ gap: 10 }}>
              <Pressable
                onPress={confirmRemove}
                disabled={removing}
                accessibilityRole="button"
                accessibilityState={{ busy: removing }}
                style={({ pressed }) => [styles.button, styles.danger, (pressed || removing) && { opacity: 0.85 }]}
              >
                {removing ? <ActivityIndicator color="#ffffff" /> : <Text style={styles.dangerText}>{t("Remove")}</Text>}
              </Pressable>
              <Pressable
                onPress={() => setConfirming(false)}
                disabled={removing}
                accessibilityRole="button"
                style={({ pressed }) => [styles.button, styles.cancel, pressed && { backgroundColor: c.pressed }]}
              >
                <Text style={styles.cancelText}>{t("Cancel")}</Text>
              </Pressable>
            </View>
          </>
        ) : (
          <>
            <View style={styles.header}>
              <Text style={styles.title} accessibilityRole="header">{t("Profile photo")}</Text>
              {hasPhoto ? (
                <Pressable
                  onPress={() => setConfirming(true)}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel={t("Remove profile photo")}
                  style={({ pressed }) => [styles.bin, pressed && { backgroundColor: c.dangerPressed }]}
                >
                  <TrashFilled width={20} height={20} color={c.dangerStrong} />
                </Pressable>
              ) : null}
            </View>

            <View style={styles.options}>
              {Platform.OS !== "web" ? (
                <Option
                  icon={<CameraLine width={26} height={26} color={c.primaryText} />}
                  label={t("Camera")}
                  onPress={() => pick("camera")}
                />
              ) : null}
              <Option
                icon={<ImageLine width={26} height={26} color={c.primaryText} />}
                label={t("Gallery")}
                onPress={() => pick("gallery")}
              />
            </View>

            <Text style={styles.note}>{t("You can change your photo {0} times every {1} days.", [PHOTO_CHANGE_LIMIT.changes, PHOTO_CHANGE_LIMIT.days])}</Text>
          </>
        )}
      </View>
    </ActionSheet>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
  container: { borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: c.sheet },
  handle: { width: 44, height: 5, backgroundColor: c.border, marginTop: 10 },
  content: { paddingHorizontal: 20, paddingTop: 16, gap: 20 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 40 },
  title: { fontFamily: "Poppins_700Bold", fontSize: 19, lineHeight: 27, color: c.textPrimary },
  bin: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.dangerSoft,
  },
  options: { flexDirection: "row", gap: 28, paddingHorizontal: 4 },
  option: { alignItems: "center", gap: 8, minWidth: 72 },
  optionIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.primarySoft,
  },
  optionLabel: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.textSecondary },
  note: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 18, color: c.scheme === "dark" ? c.textSecondary : c.textMuted },
  dangerIcon: {
    alignSelf: "center",
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.dangerSoft,
  },
  message: {
    fontFamily: "Poppins_400Regular",
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    color: c.textSecondary,
    maxWidth: 320,
  },
  button: { height: 52, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  danger: { backgroundColor: c.dangerSolid },
  dangerText: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: "#ffffff" },
  cancel: { borderWidth: 1, borderColor: c.border },
  cancelText: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.textPrimary },
  });
