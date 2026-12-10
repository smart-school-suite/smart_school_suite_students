import { Stack } from "expo-router";

function ProfileLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* The photo viewer fades in on black, as in WhatsApp. */}
      <Stack.Screen name="Photo" options={{ animation: "fade", contentStyle: { backgroundColor: "#000000" } }} />
    </Stack>
  );
}
export default ProfileLayout;
