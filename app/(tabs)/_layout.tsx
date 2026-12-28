import { Tabs } from "expo-router/js-tabs";
import React from "react";

import ErrorFallback from "@/components/ErrorFallback";
import { HapticTab } from "@/components/haptic-tab";
import { colorPrimitives } from "@/constants/theme";
import { lightModeStyles } from "@/styles/theme/light";
import { Platform, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TabIcon } from "../../components/navigation/TabIcon";
import { useResolvedScheme } from "../../hooks/useThemePreference";
import { DARK } from "../../theme/palette";
import { currentLanguage, t } from "../../i18n/t";
// Home is the tab a student lands on (e.g. right after signing in).
export const unstable_settings = {
  anchor: "Home",
};

// A crash inside one tab shows a retry screen instead of closing the app.
export function ErrorBoundary(props: { error: Error; retry: () => Promise<void> }) {
  return <ErrorFallback {...props} />;
}

// The tab buttons' own height; the room for the phone's navigation bar is
// added under it.
const TAB_CONTENT_HEIGHT = 63;

/**
 * The tab bar sits above the phone's own navigation: Android's three-button
 * bar or gesture handle (the app draws edge to edge) and the iPhone home
 * indicator. It was a fixed 83 high with 20 at the bottom, so on Android
 * phones with navigation buttons the tabs sat under those buttons.
 */
function useTabBarStyles() {
  const insets = useSafeAreaInsets();
  // iOS keeps its earlier look; Android gets the bar's real height, or a
  // small margin on phones that report none.
  const bottom = Platform.OS === "ios" ? 20 : Math.max(insets.bottom, 12);
  const tabBarStyle = {
    ...lightModeStyles.bgLight,
    borderTopWidth: 0.5,
    borderTopColor: colorPrimitives.light.colorBorder,
    height: TAB_CONTENT_HEIGHT + bottom,
    paddingBottom: bottom,
  };
  // Dark mode is rolled out screen by screen: while a screen that supports
  // it is in front, the tab bar matches it.
  const darkTabBar = {
    tabBarStyle: { ...tabBarStyle, backgroundColor: DARK.background, borderTopColor: DARK.border },
    tabBarInactiveTintColor: DARK.textMuted,
  };
  return { tabBarStyle, darkTabBar };
}

export default function TabLayout() {
  const dark = useResolvedScheme() === "dark";
  const { tabBarStyle, darkTabBar } = useTabBarStyles();
  return (
    <Tabs
      backBehavior="initialRoute"
      screenOptions={{
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarActiveTintColor: colorPrimitives.light.tabBarActiveColor,
        tabBarInactiveTintColor: colorPrimitives.light.tabBarInactiveColor,
        // The active tab's label is bolder; the bar under it comes from HapticTab.
        tabBarLabel: ({ focused, color, children }) => (
          <Text
            style={{
              color,
              fontSize: 12,
              marginTop: 2,
              fontFamily: focused ? "Poppins_600SemiBold" : "Poppins_400Regular",
            }}
          >
            {children}
          </Text>
        ),
        tabBarStyle,
      }}
    >
      <Tabs.Screen
        name={"Home"}
        options={{
          title: t("Home"),
          ...(dark ? darkTabBar : null),
          tabBarIcon: ({ color, focused }) => <TabIcon name="Home" color={color} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name={"Schedule"}
        options={{
          // "Emploi du temps" is too long under the icon: the tab gets a shorter word.
          title: currentLanguage() === "fr" ? "Horaires" : t("Schedule"),
          ...(dark ? darkTabBar : null),
          tabBarIcon: ({ color, focused }) => <TabIcon name="Schedule" color={color} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name={"Exam"}
        options={{
          title: t("Exam"),
          ...(dark ? darkTabBar : null),
          tabBarIcon: ({ color, focused }) => <TabIcon name="Exam" color={color} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name={"Resit"}
        options={{
          title: t("Resit"),
          ...(dark ? darkTabBar : null),
          tabBarIcon: ({ color, focused }) => <TabIcon name="Resit" color={color} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name={"Course"}
        options={{
          title: t("Course"),
          ...(dark ? darkTabBar : null),
          tabBarIcon: ({ color, focused }) => <TabIcon name="Course" color={color} focused={focused} />,
        }}
      />
    </Tabs>
  );
}
