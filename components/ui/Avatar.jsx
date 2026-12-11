import { useEffect, useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { useColors } from "../../theme/ThemeScope";
import { assetUrl } from "../../utils/assets";

/** "Jane", "Student" -> "JS"; falls back to the full name when first/last are missing. */
export const getInitials = (firstName, lastName, fallbackName) => {
  const parts = [firstName, lastName].map((p) => String(p ?? "").trim()).filter(Boolean);
  const source = parts.length ? parts : String(fallbackName ?? "").trim().split(/\s+/);
  return source
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
};

/** Image candidates for a student's current avatar (CDN by object key, then any url). */
export const getAvatarSources = (user) =>
  [assetUrl(user?.current_avatar?.object_key), user?.current_avatar?.url].filter(
    (source, index, sources) => Boolean(source) && sources.indexOf(source) === index,
  );

/**
 * Round avatar: the photo when there is one, otherwise (or if every photo
 * fails to load) the person's initials on a light primary background.
 */
export default function Avatar({ sources = [], initials, size = 44, accessibilityLabel }) {
  const list = (Array.isArray(sources) ? sources : [sources]).filter(Boolean);
  const key = list.join("|");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => setAttempt(0), [key]);

  const current = list[attempt];
  const frame = { width: size, height: size, borderRadius: size / 2 };
  const colors = useColors();

  return (
    <View
      style={[styles.base, frame, { backgroundColor: colors.avatarBg }]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
    >
      {current ? (
        <Image
          key={current}
          source={{ uri: current }}
          style={frame}
          resizeMode="cover"
          onError={() => setAttempt((n) => n + 1)}
        />
      ) : (
        <Text style={[styles.initials, { fontSize: Math.round(size * 0.36), color: colors.avatarText }]}>{initials || "?"}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  initials: { fontFamily: "Poppins_600SemiBold" },
});
