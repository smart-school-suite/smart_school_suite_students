import { useColorScheme } from "@/hooks/use-color-scheme";
import {
  Poppins_300Light,
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
  useFonts,
} from "@expo-google-fonts/poppins";
import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";
import { SheetProvider } from "react-native-actions-sheet";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import "react-native-reanimated";
import { Provider } from "react-redux";
import { PersistGate } from "redux-persist/integration/react";
import AppContent from "../app/appContent";
import ErrorFallback from "../components/ErrorFallback";
import { AuthProvider } from "../context/authContext";
import { useLanguage, useLanguageReady } from "../i18n";
import "../sheets/sheets";
import { persistor, store } from "../store/reduxStore";

export const unstable_settings = {
  anchor: "(tabs)",
};

// Any render error below this layout shows a recoverable screen instead of
// closing the app.
export function ErrorBoundary(props) {
  return <ErrorFallback {...props} />;
}

// The native splash screen (configured in app.json) stays up until the app
// can draw its first real screen: see useAppReady below.
SplashScreen.preventAutoHideAsync().catch(() => {});
// The splash (brand blue, white logo; same in dark mode) fades into the app
// rather than cutting to it.
SplashScreen.setOptions({ duration: 350, fade: true });

/**
 * True once the saved session has been read back from storage. Until then
 * PersistGate draws nothing and the app doesn't yet know whether the student
 * is signed in, so hiding the splash earlier shows a blank frame (or the
 * sign-in screen for a moment). redux-persist gives up after its timeout, so
 * this always becomes true.
 */
function useStoreRehydrated() {
  const [rehydrated, setRehydrated] = useState(
    () => persistor.getState().bootstrapped,
  );

  useEffect(() => {
    if (rehydrated) return undefined;
    const check = () => {
      if (persistor.getState().bootstrapped) setRehydrated(true);
    };
    const unsubscribe = persistor.subscribe(check);
    check(); // it may have finished before we subscribed
    return unsubscribe;
  }, [rehydrated]);

  return rehydrated;
}

// Created once: building it inside the component dropped the whole cache on
// every re-render of the root layout.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      refetchOnWindowFocus: true,
      // Do not retry requests the server rejected (401, 403, 404, 422...).
      retry: (failureCount, error) => {
        const status = error?.response?.status;
        if (status && status >= 400 && status < 500) return false;
        return failureCount < 2;
      },
    },
    mutations: {
      retry: false,
    },
  },
});

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [loaded, error] = useFonts({
    Poppins_300Light,
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });

  const rehydrated = useStoreRehydrated();
  const languageReady = useLanguageReady();
  const language = useLanguage();
  // A font that fails to load falls back to the system font rather than
  // keeping the splash up.
  const fontsReady = loaded || Boolean(error);
  const ready = fontsReady && rehydrated && languageReady;

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [ready]);

  if (!ready) {
    return null;
  }
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Provider store={store}>
        <PersistGate loading={null} persistor={persistor}>
          <QueryClientProvider client={queryClient}>
            <AuthProvider>
              <SheetProvider>
                <ThemeProvider
                  value={colorScheme === "dark" ? DarkTheme : DefaultTheme}
                >
                  {/* Keyed by language: switching it draws every screen
                      again, so each text is translated anew. */}
                  <AppContent key={language} />
                </ThemeProvider>
              </SheetProvider>
            </AuthProvider>
          </QueryClientProvider>
        </PersistGate>
      </Provider>
    </GestureHandlerRootView>
  );
}
