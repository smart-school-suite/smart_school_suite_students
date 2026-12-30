import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef } from "react";
import { useSelector } from "react-redux";
import PushNotificationsBridge from "../components/PushNotificationsBridge";
import { useDownloadsOwner } from "../hooks/api/material/useMaterials";
import { t } from "../i18n/t";

const AppContent = () => {
  const router = useRouter();
  useDownloadsOwner();
  const isAuthenticated = useSelector((state) => Boolean(state.auth?.isAuthenticated));

  // When the student signs in, always land on the Home tab. Only reacts to
  // the signed-out -> signed-in change, so a cold start with a saved session
  // (or a deep link) still opens where it was asked to.
  const wasAuthenticated = useRef(isAuthenticated);
  useEffect(() => {
    const justSignedIn = isAuthenticated && !wasAuthenticated.current;
    wasAuthenticated.current = isAuthenticated;
    if (justSignedIn) router.replace("/Home");
  }, [isAuthenticated, router]);

  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        {/* Signed-in screens: unreachable (even by deep link) when signed out;
            asking for one then opens Login. */}
        <Stack.Protected guard={isAuthenticated} redirectTo="/Login">
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="profile" />
          <Stack.Screen name="course-materials/[courseId]" />
          <Stack.Screen name="downloads" />
          <Stack.Screen name="setting" />
          <Stack.Screen name="exam/exam-grading" />
          <Stack.Screen name="exam/exam-result" />
          <Stack.Screen name="exam/exam-timetable" />
          <Stack.Screen name="exam/resit-timetable" />
          <Stack.Screen name="election" />
          <Stack.Screen name="event/[eventId]" />
          <Stack.Screen name="notification" />
          <Stack.Screen
            name="modal"
            options={{ presentation: "modal", title: t("Modal") }}
          />
        </Stack.Protected>
        {/* Sign-in screens: left automatically once the student is signed in.
            redirectTo matters on every cold start: the launcher opens the app
            at "/" (sssstudent:///), which is the onboarding screen in (auth).
            Without it expo-router fell back to "/(tabs)", which matches no
            route, and showed "Unmatched Route" to every signed-in student. */}
        <Stack.Protected guard={!isAuthenticated} redirectTo="/Home">
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
      </Stack>
      <StatusBar style="auto" />
      <PushNotificationsBridge />
    </>
  );
};
export default AppContent;
