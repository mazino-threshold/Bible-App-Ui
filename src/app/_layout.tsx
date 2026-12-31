import { useIsRestoring } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { persistOptions } from '@/api/persist';
import { queryClient } from '@/api/query-client';
import { SessionProvider, useSession } from '@/auth/session';
import { ToastHost } from '@/components/toast-host';
import { UpdateRequiredScreen } from '@/components/update-required-screen';
import { useUpdateRequired } from '@/app-version';
import { colors } from '@/constants/theme';

// Keep the splash screen up until we know whether someone is signed in (and their saved data is loaded)
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    // Saved query data is restored from the phone first, so screens open straight away (and offline)
    <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
      <SessionProvider>
        {/* Tracks the keyboard on both platforms. Android draws edge-to-edge, so the system no longer
            shrinks the screen for it, and forms would sit behind the keyboard without this */}
        <KeyboardProvider>
          <StatusBar style="dark" />
          <RootNavigator />
          <ToastHost />
        </KeyboardProvider>
      </SessionProvider>
    </PersistQueryClientProvider>
  );
}

function RootNavigator() {
  const { isLoading, user, isFirstTime } = useSession();
  const isRestoring = useIsRestoring();
  const updateRequired = useUpdateRequired();

  useEffect(() => {
    if (!isLoading && !isRestoring) SplashScreen.hide();
  }, [isLoading, isRestoring]);

  // Always render the navigator (the splash screen covers it while loading).
  // Returning null here leaves the router nothing to resolve the opening URL against.
  // For the same reason, Update required covers the navigator rather than replacing it.
  return (
    <>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        {/* Signed out: a phone no one has signed in on before opens on Register, otherwise Sign in */}
        <Stack.Protected guard={!!user} redirectTo={isFirstTime ? '/register' : '/sign-in'}>
          <Stack.Screen name="(app)" />
          {/* Today's Bible text, opened from the Readings tab. Full screen over the tabs, with a back button */}
          <Stack.Screen name="read" />
          <Stack.Screen name="delete-account" />
        </Stack.Protected>
        <Stack.Protected guard={!user} redirectTo="/">
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
      </Stack>
      {updateRequired ? (
        <View style={styles.cover}>
          <UpdateRequiredScreen />
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  cover: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: colors.background },
});
