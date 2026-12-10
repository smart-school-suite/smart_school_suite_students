import { useState } from "react";
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import ActionSheet, { SheetManager } from "react-native-actions-sheet";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CameraLine } from "../../assets/icons/CameraLine";
import { ImageLine } from "../../assets/icons/ImageLine";
import { TrashFilled } from "../../assets/icons/TrashFilled";
import { colorPrimitives } from "../../constants/theme";
import { PHOTO_CHANGE_LIMIT, useProfilePhoto } from "../../hooks/useProfilePhoto";

const c = colorPrimitives;

function Option({ icon, label, onPress }) {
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
 * Opened with SheetManager.show("profile-photo-sheet").
 */
export default function ProfilePhotoSheet(props) {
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
              <TrashFilled width={26} height={26} color={c.danger[700]} />
            </View>
            <View style={{ gap: 6, alignItems: "center" }}>
              <Text style={styles.title} accessibilityRole="header">
                Remove profile photo?
              </Text>
              <Text style={styles.message}>Your initials will show instead until you add a new photo.</Text>
            </View>
            <View style={{ gap: 10 }}>
              <Pressable
                onPress={confirmRemove}
                disabled={removing}
                accessibilityRole="button"
                accessibilityState={{ busy: removing }}
                style={({ pressed }) => [styles.button, styles.danger, (pressed || removing) && { opacity: 0.85 }]}
              >
                {removing ? <ActivityIndicator color="#ffffff" /> : <Text style={styles.dangerText}>Remove</Text>}
              </Pressable>
              <Pressable
                onPress={() => setConfirming(false)}
                disabled={removing}
                accessibilityRole="button"
                style={({ pressed }) => [styles.button, styles.cancel, pressed && { backgroundColor: c.light.colorSurface }]}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
            </View>
          </>
        ) : (
          <>
            <View style={styles.header}>
              <Text style={styles.title} accessibilityRole="header">
                Profile photo
              </Text>
              {hasPhoto ? (
                <Pressable
                  onPress={() => setConfirming(true)}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel="Remove profile photo"
                  style={({ pressed }) => [styles.bin, pressed && { backgroundColor: c.danger[100] }]}
                >
                  <TrashFilled width={20} height={20} color={c.danger[700]} />
                </Pressable>
              ) : null}
            </View>

            <View style={styles.options}>
              {Platform.OS !== "web" ? (
                <Option
                  icon={<CameraLine width={26} height={26} color={c.primary[700]} />}
                  label="Camera"
                  onPress={() => pick("camera")}
                />
              ) : null}
              <Option
                icon={<ImageLine width={26} height={26} color={c.primary[700]} />}
                label="Gallery"
                onPress={() => pick("gallery")}
              />
            </View>

            <Text style={styles.note}>
              You can change your photo {PHOTO_CHANGE_LIMIT.changes} times every {PHOTO_CHANGE_LIMIT.days} days.
            </Text>
          </>
        )}
      </View>
    </ActionSheet>
  );
}

const styles = StyleSheet.create({
  container: { borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: "#ffffff" },
  handle: { width: 44, height: 5, backgroundColor: c.light.colorBorder, marginTop: 10 },
  content: { paddingHorizontal: 20, paddingTop: 16, gap: 20 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 40 },
  title: { fontFamily: "Poppins_700Bold", fontSize: 19, lineHeight: 27, color: c.light.colorTextPrimary },
  bin: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.danger[50],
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
    borderColor: c.light.colorBorder,
    backgroundColor: c.primary[50],
  },
  optionLabel: { fontFamily: "Poppins_500Medium", fontSize: 13, color: c.light.colorTextSecondary },
  note: { fontFamily: "Poppins_400Regular", fontSize: 12, lineHeight: 18, color: c.light.colorTextMuted },
  dangerIcon: {
    alignSelf: "center",
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.danger[50],
  },
  message: {
    fontFamily: "Poppins_400Regular",
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    color: c.light.colorTextSecondary,
    maxWidth: 320,
  },
  button: { height: 52, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  danger: { backgroundColor: c.danger[700] },
  dangerText: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: "#ffffff" },
  cancel: { borderWidth: 1, borderColor: c.light.colorBorder },
  cancelText: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: c.light.colorTextPrimary },
});
