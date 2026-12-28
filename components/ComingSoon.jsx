import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Back } from "../assets/icons/Back";
import { colorPrimitives } from "../constants/theme";
import { lightModeStyles } from "../styles/theme/light";
import { utilityStyles } from "../styles/utility";
import { t } from "../i18n/t";

// Placeholder for screens that are linked from the app but not built yet,
// so the student is never left on a blank page with no way back.
export default function ComingSoon({ title, fallbackHref = "/Home" }) {
  const router = useRouter();
  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace(fallbackHref);
  };
  return (
    <SafeAreaView style={[utilityStyles.flex1, { backgroundColor: "#fff" }]}>
      <View style={{ paddingInline: 20, paddingTop: 10 }}>
        <Pressable onPress={goBack} hitSlop={12} accessibilityLabel={t("Go back")}>
          <Back width={24} height={24} color={colorPrimitives.light.colorTextPrimary} />
        </Pressable>
      </View>
      <View
        style={[
          utilityStyles.flex1,
          utilityStyles.alignCenter,
          utilityStyles.justifyCenter,
          utilityStyles.gSm,
          { paddingInline: 20 },
        ]}
      >
        <Text style={[utilityStyles.textXl, utilityStyles.fontBold, lightModeStyles.textLight]}>
          {title}
        </Text>
        <Text style={[utilityStyles.fontRegular, lightModeStyles.textLight, utilityStyles.textCenter]}>{t("This section is coming soon.")}</Text>
      </View>
    </SafeAreaView>
  );
}
