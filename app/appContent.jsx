import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useSelector } from "react-redux";

const AppContent = () => {
  const isAuthenticated = useSelector((state) => Boolean(state.auth?.isAuthenticated));
  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        {/* Signed-in screens: unreachable (even by deep link) when signed out. */}
        <Stack.Protected guard={isAuthenticated}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="profile" />
          <Stack.Screen name="setting" />
          <Stack.Screen name="exam" />
          <Stack.Screen name="election" />
          <Stack.Screen name="notification" />
          <Stack.Screen
            name="modal"
            options={{ presentation: "modal", title: "Modal" }}
          />
        </Stack.Protected>
        {/* Sign-in screens: left automatically once the student is signed in. */}
        <Stack.Protected guard={!isAuthenticated}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
      </Stack>
      <StatusBar style="auto" />
    </>
  );
};
export default AppContent;
