import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { t } from "../i18n/t";

// Shown by expo-router's ErrorBoundary when a screen throws while rendering.
// It must not depend on Redux, React Query or the theme, because it can be
// rendered outside of those providers.
export default function ErrorFallback({ error, retry }) {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>{t("Something went wrong")}</Text>
        <Text style={styles.message}>{t("This screen ran into a problem. You can try again, and if it keeps happening please restart the app.")}</Text>
        {__DEV__ && error?.message ? (
          <ScrollView style={styles.details}>
            <Text style={styles.detailsText}>{String(error.message)}</Text>
          </ScrollView>
        ) : null}
        {typeof retry === "function" ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => retry()}
            style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
          >
            <Text style={styles.buttonText}>{t("Try Again")}</Text>
          </Pressable>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#ffffff" },
  content: { flex: 1, justifyContent: "center", paddingHorizontal: 24, gap: 16 },
  title: { fontSize: 22, fontWeight: "700", color: "#111827", textAlign: "center" },
  message: { fontSize: 15, color: "#4B5563", textAlign: "center", lineHeight: 22 },
  details: { maxHeight: 160, backgroundColor: "#F3F4F6", borderRadius: 8, padding: 12 },
  detailsText: { fontSize: 12, color: "#B91C1C" },
  button: {
    backgroundColor: "#0ea7e9",
    borderRadius: 999,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonPressed: { opacity: 0.8 },
  buttonText: { color: "#ffffff", fontSize: 15, fontWeight: "600" },
});
