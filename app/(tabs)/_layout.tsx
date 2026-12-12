import { Tabs } from "expo-router/js-tabs";
import React from "react";

import ErrorFallback from "@/components/ErrorFallback";
import { HapticTab } from "@/components/haptic-tab";
import { colorPrimitives } from "@/constants/theme";
import { lightModeStyles } from "@/styles/theme/light";
import { Platform, Text } from "react-native";
import { BookFilled } from "../../assets/icons/BookFilled";
import { BookLine } from "../../assets/icons/BookLine";
import { CalendarFilled } from "../../assets/icons/CalendarFilled";
import { CalendarLine } from "../../assets/icons/CalendarLine";
import { ExamFilled } from "../../assets/icons/ExamFilled";
import { ExamLine } from "../../assets/icons/ExamLine";
import { HomeFilled } from "../../assets/icons/HomeFilled";
import { HomeLine } from "../../assets/icons/HomeLine";
import { ResitFilled } from "../../assets/icons/ResitFilled";
import { ResitLine } from "../../assets/icons/ResitLine";
import { useResolvedScheme } from "../../hooks/useThemePreference";
import { DARK } from "../../theme/palette";
// Home is the tab a student lands on (e.g. right after signing in).
export const unstable_settings = {
  anchor: "Home",
};

// A crash inside one tab shows a retry screen instead of closing the app.
export function ErrorBoundary(props: { error: Error; retry: () => Promise<void> }) {
  return <ErrorFallback {...props} />;
}

const tabBarStyle = {
  ...lightModeStyles.bgLight,
  borderTopWidth: 0.5,
  borderTopColor: colorPrimitives.light.colorBorder,
  height: Platform.OS === "ios" ? 83 : 83,
  paddingBottom: Platform.OS === "ios" ? 20 : 20,
};

// Dark mode is rolled out screen by screen: while a screen that supports it
// is in front, the tab bar matches it.
const darkTabBar = {
  tabBarStyle: { ...tabBarStyle, backgroundColor: DARK.background, borderTopColor: DARK.border },
  tabBarInactiveTintColor: DARK.textMuted,
};

export default function TabLayout() {
  const dark = useResolvedScheme() === "dark";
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
          title: "Home",
          ...(dark ? darkTabBar : null),
          tabBarIcon: ({ color, focused }) => {
            if (focused) {
              return <HomeFilled color={color} width={24} height={24} />;
            }
            return <HomeLine color={color} width={24} height={24} />;
          },
        }}
      />
      <Tabs.Screen
        name={"Schedule"}
        options={{
          title: "Schedule",
          ...(dark ? darkTabBar : null),
          tabBarIcon: ({ color, focused }) => {
            if (focused) {
              return <CalendarFilled color={color} width={24} height={24} />;
            }
            return <CalendarLine color={color} width={24} height={24} />;
          },
        }}
      />
      <Tabs.Screen
        name={"Exam"}
        options={{
          title: "Exam",
          ...(dark ? darkTabBar : null),
          tabBarIcon: ({ color, focused }) => {
            if (focused) {
              return <ExamFilled color={color} width={24} height={24} />;
            }
            return <ExamLine color={color} width={24} height={24} />;
          },
        }}
      />
      <Tabs.Screen
        name={"Resit"}
        options={{
          title: "Resit",
          ...(dark ? darkTabBar : null),
          tabBarIcon: ({ color, focused }) => {
            if (focused) {
              return <ResitFilled color={color} width={24} height={24} />;
            }
            return <ResitLine color={color} width={24} height={24} />;
          },
        }}
      />
      <Tabs.Screen
        name={"Course"}
        options={{
          title: "Course",
          ...(dark ? darkTabBar : null),
          tabBarIcon: ({ color, focused }) => {
            if (focused) {
              return <BookFilled color={color} width={24} height={24} />;
            }
            return <BookLine color={color} width={24} height={24} />;
          },
        }}
      />
    </Tabs>
  );
}
