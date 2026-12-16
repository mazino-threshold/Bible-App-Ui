import { useIsRestoring } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { persistOptions } from '@/api/persist';
import { queryClient } from '@/api/query-client';
import { SessionProvider, useSession } from '@/auth/session';
import { ToastHost } from '@/components/toast-host';
import { colors } from '@/constants/theme';

// Keep the splash screen up until we know whether someone is signed in (and their saved data is loaded)
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    // Saved query data is restored from the phone first, so screens open straight away (and offline)
    <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
      <SessionProvider>
        <StatusBar style="dark" />
        <RootNavigator />
        <ToastHost />
      </SessionProvider>
    </PersistQueryClientProvider>
  );
}

function RootNavigator() {
  const { isLoading, user } = useSession();
  const isRestoring = useIsRestoring();

  useEffect(() => {
    if (!isLoading && !isRestoring) SplashScreen.hide();
  }, [isLoading, isRestoring]);

  // Always render the navigator (the splash screen covers it while loading).
  // Returning null here leaves the router nothing to resolve the opening URL against.
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Protected guard={!!user} redirectTo="/sign-in">
        <Stack.Screen name="(app)" />
        {/* Today's Bible text, opened from the Readings tab. Full screen over the tabs, with a back button */}
        <Stack.Screen name="read" />
        <Stack.Screen name="delete-account" />
      </Stack.Protected>
      <Stack.Protected guard={!user} redirectTo="/">
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}
