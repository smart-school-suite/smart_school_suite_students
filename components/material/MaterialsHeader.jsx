import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Back } from "../../assets/icons/Back";
import { t } from "../../i18n/t";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";

/** Back, a title and a line under it. */
export default function MaterialsHeader({ title, subtitle }) {
  const router = useRouter();
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const goBack = () => (router.canGoBack() ? router.back() : router.replace("/Course"));
  return (
    <View style={{ gap: 4 }}>
      <Pressable onPress={goBack} hitSlop={12} accessibilityRole="button" accessibilityLabel={t("Go back")} style={styles.back}>
        <Back width={24} height={24} color={c.textPrimary} />
      </Pressable>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {subtitle ? (
        <Text style={styles.subtitle} numberOfLines={2}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

const makeStyles = (c) =>
  StyleSheet.create({
    back: { width: 32, height: 32, justifyContent: "center", marginBottom: 4 },
    title: { fontFamily: "Poppins_700Bold", fontSize: 26, lineHeight: 36, color: c.textPrimary },
    subtitle: { fontFamily: "Poppins_500Medium", fontSize: 14, lineHeight: 21, color: c.textSecondary },
  });
