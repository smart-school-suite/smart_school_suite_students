import { useRouter } from "expo-router";
import { StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AuthHero } from "../../components/auth/AuthBrand";
import { PrimaryButton } from "../../components/auth/AuthUi";
import { utilityStyles } from "../../styles/utility";
import { useColors, useThemedStyles } from "../../theme/ThemeScope";
import { useStatusBarFor } from "../../theme/useStatusBarFor";
import { t } from "../../i18n/t";

/** The welcome screen: the brand panel (as on the desktop sign-in), then Get Started. */
function OnboardScreen() {
  const router = useRouter();
  const c = useColors();
  const styles = useThemedStyles(makeStyles);
  const { width, height } = useWindowDimensions();
  useStatusBarFor(c);

  return (
    <View style={styles.screen}>
      <AuthHero width={width} height={Math.round(height * 0.56)} />
      <SafeAreaView style={utilityStyles.flex1} edges={["bottom", "left", "right"]}>
        <View style={styles.content}>
          <View style={styles.bottom}>
            <View style={[utilityStyles.flexCol, utilityStyles.gMd]}>
              <Text style={styles.title}>{t("All your school in one app")}</Text>
              <Text style={styles.body}>{t("Access your school timetable, monitor your progress, and never miss an important event or deadline again.")}</Text>
            </View>
            <PrimaryButton title={t("Get Started")} onPress={() => router.push("/Login")} />
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}
export default OnboardScreen;

const makeStyles = (c) =>
  StyleSheet.create({
    screen: { flex: 1, flexDirection: "column", backgroundColor: c.background },
    content: { paddingHorizontal: 20, paddingTop: 24, paddingBottom: 16, flex: 1, flexDirection: "column" },
    bottom: { marginTop: "auto", flexDirection: "column", gap: 24 },
    title: { ...utilityStyles.text3Xl, ...utilityStyles.fontBold, color: c.textPrimary },
    body: { ...utilityStyles.textMd, ...utilityStyles.fontRegular, color: c.textSecondary },
  });
