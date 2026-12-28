import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useThemedStyles } from "../../theme/ThemeScope";
import { describeApiError } from "../../utils/safe";
import { t } from "../../i18n/t";

// The mascot, a little book, in the pose that fits the moment.
const MASCOT = {
  error: require("../../assets/images/maskot/error.png"),
  notFound: require("../../assets/images/maskot/404.png"),
  sad: require("../../assets/images/maskot/sad.png"),
  happy: require("../../assets/images/maskot/happy.png"),
};

// Which pose each kind of failure gets.
const MASCOT_FOR_ERROR = { offline: "sad", notFound: "notFound", server: "error" };

function Mascot({ pose }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Image
      source={MASCOT[pose] ?? MASCOT.sad}
      style={styles.mascot}
      accessibilityIgnoresInvertColors
      accessible={false}
    />
  );
}

// Shown when a request fails: the mascot, what went wrong and a way to try again.
export function QueryError({ error, onRetry, title, message }) {
  const described = describeApiError(error);
  const heading = title ?? described.title;
  const body = message ?? described.message;
  const styles = useThemedStyles(makeStyles);

  return (
    <View style={styles.container} accessibilityRole="alert">
      <Mascot pose={MASCOT_FOR_ERROR[described.kind]} />
      <View style={styles.copy}>
        <Text style={styles.title}>{heading}</Text>
        {body && body !== heading ? <Text style={styles.message}>{body}</Text> : null}
      </View>
      {typeof onRetry === "function" ? (
        <Pressable
          onPress={() => onRetry()}
          accessibilityRole="button"
          style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
        >
          <Text style={styles.buttonText}>{t("Try Again")}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

// Shown when a request succeeded but returned nothing.
export function EmptyState({ title, message = t("Nothing to show yet."), mascot = "sad" }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.container}>
      <Mascot pose={mascot} />
      <View style={styles.copy}>
        {title ? <Text style={styles.title}>{title}</Text> : null}
        <Text style={title ? styles.message : styles.title}>{message}</Text>
      </View>
    </View>
  );
}

// Colours come from the theme scope (light outside one).
const makeStyles = (c) => StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    paddingVertical: 24,
    paddingHorizontal: 16,
  },
  // The artwork is 2:3.
  mascot: { width: 132, height: 198, resizeMode: "contain" },
  copy: { alignItems: "center", gap: 4, maxWidth: 320 },
  title: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 17,
    lineHeight: 24,
    textAlign: "center",
    color: c.textPrimary,
  },
  message: {
    fontFamily: "Poppins_400Regular",
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    color: c.scheme === "dark" ? c.textSecondary : c.textMuted,
  },
  button: {
    backgroundColor: c.primary,
    borderRadius: 999,
    paddingHorizontal: 28,
    paddingVertical: 12,
  },
  buttonPressed: { opacity: 0.85 },
  buttonText: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: c.onPrimary },
});
