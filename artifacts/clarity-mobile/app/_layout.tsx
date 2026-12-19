import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import * as Notifications from "expo-notifications";
import { Stack, useRootNavigationState, useRouter } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect, useRef } from "react";
import { Platform } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { MorningBriefScheduler } from "@/components/MorningBriefScheduler";
import { AppDataProvider } from "@/context/AppDataContext";
import { BriefSettingsProvider } from "@/lib/briefSettings";
import { FirebaseAuthGate, FirebaseAuthProvider } from "@/lib/firebase-auth";

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

if (Platform.OS !== "web") {
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: false,
        shouldSetBadge: false,
      }),
    });
  } catch (error) {
    console.warn("Couldn't set the notification display handler", error);
  }
}

function RootLayoutNav() {
  const router = useRouter();
  const navigationReady = Boolean(useRootNavigationState()?.key);
  const lastHandled = useRef<string | null>(null);

  useEffect(() => {
    if (Platform.OS === "web" || !navigationReady) return;

    let active = true;
    function openBrief(response: Notifications.NotificationResponse | null) {
      if (!active || !response) return;
      const { date, request } = response.notification;
      if (request.content.data?.url !== "/today") return;

      const responseKey = `${request.identifier}:${date}`;
      if (lastHandled.current === responseKey) return;
      lastHandled.current = responseKey;
      router.push("/today");
      void Notifications.clearLastNotificationResponseAsync().catch((error) => {
        console.warn("Couldn't clear the Morning Brief notification tap", error);
      });
    }

    let subscription: ReturnType<typeof Notifications.addNotificationResponseReceivedListener> | undefined;
    try {
      subscription = Notifications.addNotificationResponseReceivedListener(openBrief);
    } catch (error) {
      console.warn("Couldn't listen for Morning Brief notification taps", error);
    }
    void Notifications.getLastNotificationResponseAsync().then(openBrief).catch((error) => {
      console.warn("Couldn't read the last notification tap", error);
    });

    return () => {
      active = false;
      subscription?.remove();
    };
  }, [navigationReady, router]);

  return (
    <Stack screenOptions={{ headerBackTitle: "Back" }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <GestureHandlerRootView>
            <KeyboardProvider>
              <FirebaseAuthProvider>
                <FirebaseAuthGate>
                  <BriefSettingsProvider>
                    <AppDataProvider>
                      <MorningBriefScheduler />
                      <RootLayoutNav />
                    </AppDataProvider>
                  </BriefSettingsProvider>
                </FirebaseAuthGate>
              </FirebaseAuthProvider>
            </KeyboardProvider>
          </GestureHandlerRootView>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
