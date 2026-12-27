import { Stack } from "expo-router";
import { ThemeScope, useColors } from "../../theme/ThemeScope";

// The sign-in flow follows the student's dark mode choice (or the device's).
export default function AuthLayout() {
  return (
    <ThemeScope>
      <AuthStack />
    </ThemeScope>
  );
}

function AuthStack() {
  const c = useColors();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        // No white flash between screens on a dark page.
        contentStyle: { backgroundColor: c.background },
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="AccountInactive" />
      <Stack.Screen name="ChangePassword" />
      <Stack.Screen name="Login" />
      <Stack.Screen name="LoginOtp" />
      <Stack.Screen name="PasswordReset" />
      <Stack.Screen name="ResetPasswordOtp" />
    </Stack>
  );
}
