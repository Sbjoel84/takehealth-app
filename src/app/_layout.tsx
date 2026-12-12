import { useEffect } from "react";
import { View } from "react-native";
import { Stack, type ErrorBoundaryProps } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import {
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
} from "@expo-google-fonts/manrope";
import { Sora_700Bold, useFonts } from "@expo-google-fonts/sora";
import { ToastHost } from "@/components/toast";
import { Button, Txt } from "@/components/ui";
import { hydrateStore, useStore } from "@/lib/store";
import { colors } from "@/theme";

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { hydrated, onboarded, session } = useStore();
  const [fontsLoaded, fontError] = useFonts({
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Sora_700Bold,
  });
  // A font failure falls back to system fonts instead of blocking the app.
  const ready = hydrated && (fontsLoaded || !!fontError);

  useEffect(() => {
    void hydrateStore();
  }, []);

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
      >
        <Stack.Screen name="index" />
        {/* `redirectTo` moves people straight to the right screen when they sign in or out. */}
        <Stack.Protected guard={!session} redirectTo="(tabs)">
          <Stack.Screen name="sign-in" />
          <Stack.Screen name="sign-up" />
          <Stack.Screen name="forgot-password" />
        </Stack.Protected>
        <Stack.Protected guard={!!session} redirectTo={onboarded ? "sign-in" : "index"}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="facilities/[id]" />
          <Stack.Screen name="appointments" />
          <Stack.Screen name="summary" />
          <Stack.Screen name="notifications" />
          <Stack.Screen name="edit-profile" />
        </Stack.Protected>
      </Stack>
      <ToastHost />
    </SafeAreaProvider>
  );
}

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    console.error(error);
    void SplashScreen.hideAsync();
  }, [error]);

  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        padding: 24,
        gap: 12,
        backgroundColor: colors.background,
      }}
    >
      <Txt v="title">This screen didn't load</Txt>
      <Txt v="muted">Something went wrong. Your saved information is still on this device.</Txt>
      <Button title="Try again" onPress={() => void retry()} />
    </View>
  );
}
